// WebRTC + Firebase Firestore Sinyalizasyon Yöneticisi

class WebRTCManager {
  constructor() {
    this.pc = null;
    this.dataChannel = null;
    this.roomId = null;
    this.isHost = false;
    this.onMessage = null;
    this.onConnected = null;
    this.onDisconnected = null;

    this.servers = {
      iceServers: [
        { urls: ['stun:stun1.l.google.com:19302', 'stun:stun2.l.google.com:19302'] }
      ],
      iceCandidatePoolSize: 10
    };
  }

  generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  setupPeerConnection() {
    this.pc = new RTCPeerConnection(this.servers);

    this.pc.onconnectionstatechange = () => {
      if (this.pc.connectionState === 'connected') {
        if (this.onConnected) this.onConnected();
      } else if (['disconnected', 'failed', 'closed'].includes(this.pc.connectionState)) {
        if (this.onDisconnected) this.onDisconnected();
      }
    };
  }

  setupDataChannel(channel) {
    this.dataChannel = channel;
    this.dataChannel.onopen = () => {
      console.log('WebRTC DataChannel açıldı!');
      if (this.onConnected) this.onConnected();
    };
    this.dataChannel.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        if (this.onMessage) this.onMessage(data);
      } catch (err) {
        console.error('Mesaj parse hatası:', err);
      }
    };
    this.dataChannel.onclose = () => {
      if (this.onDisconnected) this.onDisconnected();
    };
  }

  send(data) {
    if (this.dataChannel && this.dataChannel.readyState === 'open') {
      this.dataChannel.send(JSON.stringify(data));
    }
  }

  async createRoom(hostName, password = '') {
    if (!db) throw new Error('Firebase yapılandırılmamış!');
    this.isHost = true;
    this.roomId = this.generateRoomCode();
    this.setupPeerConnection();

    const channel = this.pc.createDataChannel('game-sync', { ordered: true });
    this.setupDataChannel(channel);

    const roomRef = db.collection('rooms').doc(this.roomId);
    const offerCandidates = roomRef.collection('offerCandidates');
    const answerCandidates = roomRef.collection('answerCandidates');

    this.pc.onicecandidate = (event) => {
      if (event.candidate) {
        offerCandidates.add(event.candidate.toJSON());
      }
    };

    const offerDescription = await this.pc.createOffer();
    await this.pc.setLocalDescription(offerDescription);

    await roomRef.set({
      hostName: hostName || 'Komutan',
      hasPassword: Boolean(password),
      password: password || '',
      status: 'waiting',
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      offer: {
        type: offerDescription.type,
        sdp: offerDescription.sdp
      }
    });

    // Rakibin cevabını dinle
    roomRef.onSnapshot((snapshot) => {
      const data = snapshot.data();
      if (!this.pc.currentRemoteDescription && data && data.answer) {
        const answerDescription = new RTCSessionDescription(data.answer);
        this.pc.setRemoteDescription(answerDescription);
      }
    });

    // Rakip ICE adaylarını dinle
    answerCandidates.onSnapshot((snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'added') {
          const candidate = new RTCIceCandidate(change.doc.data());
          this.pc.addIceCandidate(candidate);
        }
      });
    });

    return this.roomId;
  }

  async joinRoom(roomId, guestName, password = '') {
    if (!db) throw new Error('Firebase yapılandırılmamış!');
    this.isHost = false;
    this.roomId = roomId.toUpperCase().trim();
    const roomRef = db.collection('rooms').doc(this.roomId);
    const roomSnapshot = await roomRef.get();

    if (!roomSnapshot.exists) {
      throw new Error('Oda bulunamadı!');
    }

    const roomData = roomSnapshot.data();
    if (roomData.status !== 'waiting') {
      throw new Error('Bu oda dolu veya oyun başlamış!');
    }
    if (roomData.hasPassword && roomData.password !== password) {
      throw new Error('Oda şifresi yanlış!');
    }

    this.setupPeerConnection();
    this.pc.ondatachannel = (event) => {
      this.setupDataChannel(event.channel);
    };

    const offerCandidates = roomRef.collection('offerCandidates');
    const answerCandidates = roomRef.collection('answerCandidates');

    this.pc.onicecandidate = (event) => {
      if (event.candidate) {
        answerCandidates.add(event.candidate.toJSON());
      }
    };

    await this.pc.setRemoteDescription(new RTCSessionDescription(roomData.offer));
    const answerDescription = await this.pc.createAnswer();
    await this.pc.setLocalDescription(answerDescription);

    await roomRef.update({
      guestName: guestName || 'Misafir',
      status: 'playing',
      answer: {
        type: answerDescription.type,
        sdp: answerDescription.sdp
      }
    });

    offerCandidates.onSnapshot((snapshot) => {
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'added') {
          this.pc.addIceCandidate(new RTCIceCandidate(change.doc.data()));
        }
      });
    });

    return roomData.hostName;
  }

  async listOpenRooms(callback) {
    if (!db) return;
    return db.collection('rooms')
      .where('status', '==', 'waiting')
      .limit(10)
      .onSnapshot((snapshot) => {
        const rooms = [];
        snapshot.forEach((doc) => {
          rooms.push({ id: doc.id, ...doc.data() });
        });
        callback(rooms);
      }, (err) => {
        console.error('listOpenRooms error:', err);
        const el = document.getElementById('open-rooms-list');
        if (el) el.innerHTML = '<p class="muted">Oda listesi hatası: ' + err.message + '</p>';
      });
  }
}
