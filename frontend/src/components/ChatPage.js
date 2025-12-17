import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import SocketIOClient from 'socket.io-client';
import { Send, Smile, Paperclip, Mic, Settings, Search } from 'lucide-react';
import LogoIcon from './LogoIcon';

const emojis = ['😀', '😂', '😍', '🤔', '😢', '🎉', '🔥', '👍', '❤️', '💯', '🚀', '✨'];
const bgSvg = encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 800'><defs><style>@keyframes float{0%{transform:translateY(0px);}50%{transform:translateY(-20px);}100%{transform:translateY(0px);}}</style></defs><rect fill='%23111827' width='1200' height='800'/><circle cx='100' cy='150' r='60' fill='%23065f46' opacity='0.15' style='animation:float 6s ease-in-out infinite'/><circle cx='1100' cy='700' r='80' fill='%23059669' opacity='0.1' style='animation:float 8s ease-in-out infinite 1s'/><path d='M200,300 Q400,200 600,300' stroke='%2310b981' stroke-width='1' fill='none' opacity='0.1'/><circle cx='300' cy='600' r='40' fill='%237c3aed' opacity='0.08'/><circle cx='900' cy='400' r='50' fill='%235b21b6' opacity='0.1'/><path d='M50,500 L100,450 L150,500' stroke='%23059669' stroke-width='1.5' fill='none' opacity='0.12'/><circle cx='600' cy='100' r='30' fill='%23ec4899' opacity='0.08'/></svg>"
);

const ChatPage = () => {
  const { username } = useParams();
  const [message, setMessage] = useState('');
  const [chats, setChats] = useState([]);
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [rateNotice, setRateNotice] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const chatEndRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const recordingTimerRef = useRef(null);
  const recordingStartedAtRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const socketUrl = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5001';
    const newSocket = SocketIOClient(socketUrl);
    setSocket(newSocket);

    newSocket.emit('join', username);

    newSocket.on('chat', (chatMessage) => {
      const now = new Date();
      const time = chatMessage?.timestamp || `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      setChats((prevChats) => [...prevChats, { ...chatMessage, timestamp: time }]);
    });

    newSocket.on('online-users', (users) => {
      setOnlineUsers(Array.isArray(users) ? users : []);
    });

    newSocket.on('voice-note', (payload) => {
      const now = new Date();
      const time = payload?.timestamp || `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      setChats((prev) => [...prev, { ...payload, timestamp: time, type: 'voice' }]);
    });

    newSocket.on('rate-limit', (info) => {
      const msg = info?.message || 'You are sending messages too quickly.';
      setRateNotice(msg);
      setTimeout(() => setRateNotice(''), 2000);
    });

    newSocket.on('image', (payload) => {
      const now = new Date();
      const time = payload?.timestamp || `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      setChats((prev) => [...prev, { ...payload, timestamp: time, type: 'image' }]);
    });

    return () => {
      newSocket.off('chat');
      newSocket.off('online-users');
      newSocket.off('rate-limit');
      newSocket.off('voice-note');
      newSocket.off('image');
      newSocket.close();
    };
  }, [username]);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chats]);

  const handleSend = () => {
    if (!socket || !socket.connected) {
      setRateNotice('Reconnecting... please wait');
      setTimeout(() => setRateNotice(''), 1500);
      return;
    }

    if (message.trim()) {
      const now = new Date();
      const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      socket.emit('chat', { sender: username, message, timestamp: time });
      setMessage('');
      setShowEmojiPicker(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleEmojiClick = (emoji) => {
    setMessage((prev) => prev + emoji);
  };

  const otherUserInitial = (name = '') => (name.charAt(0) || '?').toUpperCase();

  const blobToDataUrl = (blob) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

  const startRecording = async () => {
    if (isRecording) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        clearInterval(recordingTimerRef.current);
        setRecordingTime(0);

        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        chunksRef.current = [];
        stream.getTracks().forEach((t) => t.stop());
        setIsRecording(false);

        if (!socket || !socket.connected) return;
        if (blob.size === 0) return;

        const durationMs = Date.now() - (recordingStartedAtRef.current || Date.now());
        const dataUrl = await blobToDataUrl(blob);
        const now = new Date();
        const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

        socket.emit('voice-note', {
          sender: username,
          audioUrl: dataUrl,
          mimeType: blob.type,
          duration: Math.max(1, Math.round(durationMs / 1000)),
          timestamp: time,
        });
      };

      recorder.start();
      recordingStartedAtRef.current = Date.now();
      setIsRecording(true);
      recordingTimerRef.current = setInterval(() => {
        setRecordingTime((t) => t + 1);
      }, 1000);
      mediaRecorderRef.current = recorder;
    } catch (err) {
      setRateNotice('Microphone blocked or unavailable');
      setTimeout(() => setRateNotice(''), 2000);
    }
  };

  const stopRecording = () => {
    if (!isRecording) return;
    clearInterval(recordingTimerRef.current);
    mediaRecorderRef.current?.stop();
  };

  const handleFileClick = () => {
    fileInputRef.current?.click();
  };

  const handleImageSelected = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setRateNotice('Please select an image');
      setTimeout(() => setRateNotice(''), 2000);
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setRateNotice('Image too large (max 2MB)');
      setTimeout(() => setRateNotice(''), 2000);
      return;
    }

    try {
      const dataUrl = await blobToDataUrl(file);
      if (!socket || !socket.connected) return;
      const now = new Date();
      const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      socket.emit('image', {
        sender: username,
        imageUrl: dataUrl,
        mimeType: file.type,
        name: file.name,
        timestamp: time,
      });
    } catch (err) {
      setRateNotice('Failed to load image');
      setTimeout(() => setRateNotice(''), 2000);
    }
  };

  useEffect(() => {
    return () => {
      clearInterval(recordingTimerRef.current);
      mediaRecorderRef.current?.stop();
    };
  }, []);

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col text-gray-100">
      <header className="bg-gray-900 border-b border-gray-800 px-4 py-3 sticky top-0 z-20 shadow-lg shadow-black/50">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3 flex-1">
              <div className="relative">
                <LogoIcon className="w-12 h-12 drop-shadow-lg" />
                <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-400 rounded-full border-2 border-gray-900 shadow-md"></div>
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="text-base font-semibold text-white truncate">BaatCheet</h1>
                <p className="text-xs text-gray-400">{onlineUsers.length} online</p>
              </div>
            </div>

            <div className="flex items-center gap-0.5">
              <button className="p-2.5 bg-gray-800/70 border border-emerald-700/60 hover:bg-emerald-700/30 rounded-full transition-all duration-200 text-emerald-300 hover:text-emerald-100 shadow-lg shadow-emerald-900/40">
                <Search className="w-5 h-5" />
              </button>
              <button className="p-2.5 bg-gray-800/70 border border-emerald-700/60 hover:bg-emerald-700/30 rounded-full transition-all duration-200 text-emerald-300 hover:text-emerald-100 shadow-lg shadow-emerald-900/40">
                <Settings className="w-5 h-5" />
              </button>
              <Link to='/' className="px-3 py-2 ml-1 bg-gray-800/70 hover:bg-gray-700 rounded-full text-sm font-semibold text-gray-200 border border-gray-700">Logout</Link>
            </div>
          </div>

          <div className="flex gap-2 pb-1 overflow-x-auto scrollbar-hide">
            {onlineUsers.length === 0 && (
              <span className="text-xs text-gray-500">No users online</span>
            )}
            {onlineUsers.map((user) => (
              <button
                key={user}
                className="flex items-center gap-2 px-3 py-1.5 bg-gray-800/50 hover:bg-gray-700/50 rounded-full border border-gray-700 transition-all duration-200 whitespace-nowrap group"
              >
                <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse group-hover:bg-green-300"></div>
                <span className="text-xs font-medium text-gray-300 group-hover:text-white">{user}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      {rateNotice && (
        <div className="bg-amber-500 text-gray-900 text-sm font-semibold px-4 py-2 text-center shadow-md">{rateNotice}</div>
      )}

      <div
        className="flex-1 overflow-y-auto px-4 py-4 space-y-2"
        style={{
          backgroundImage: `url("data:image/svg+xml,${bgSvg}")`,
          backgroundSize: 'cover',
          backgroundAttachment: 'fixed',
        }}
      >
        <div className="max-w-3xl mx-auto space-y-1">
          <div className="flex justify-center py-4">
            <div className="text-xs font-medium text-gray-500 bg-gray-800/40 px-3 py-1 rounded-full border border-gray-700/50">
              Today
            </div>
          </div>

          {chats.map((chat, idx) => {
            const isMe = chat.sender === username;
            const initial = otherUserInitial(chat.sender);
            return (
              <div
                key={`${chat.sender}-${idx}-${chat.timestamp || ''}`}
                className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-fade-in group px-2`}
                style={{ animationDelay: `${idx * 50}ms` }}
              >
                <div className={`flex gap-2 max-w-xs lg:max-w-md ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                  {!isMe && (
                    <div className="w-7 h-7 bg-gradient-to-br from-green-500 to-emerald-600 rounded-full flex-shrink-0 flex items-center justify-center shadow-md">
                      <span className="text-white text-xs font-bold">{initial}</span>
                    </div>
                  )}

                  <div className={`flex flex-col gap-0.5 ${isMe ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`px-3 py-2 rounded-2xl transition-all duration-200 shadow-md hover:shadow-lg ${
                        isMe
                          ? 'bg-green-600 hover:bg-green-700 text-white rounded-br-sm'
                          : 'bg-gray-800 hover:bg-gray-700 text-gray-100 rounded-bl-sm'
                      }`}
                    >
                      {chat.type === 'voice' ? (
                        <div className="flex flex-col gap-1">
                          <audio
                            controls
                            src={chat.audioUrl}
                            className="w-52 md:w-64"
                          >
                            Your browser does not support the audio element.
                          </audio>
                          {chat.duration && (
                            <span className="text-xs text-gray-200/80">{chat.duration}s</span>
                          )}
                        </div>
                      ) : chat.type === 'image' ? (
                        <div className="flex flex-col gap-1">
                          <img
                            src={chat.imageUrl}
                            alt={chat.name || 'image'}
                            className="max-w-xs md:max-w-sm rounded-lg border border-gray-700/60"
                            loading="lazy"
                          />
                          {chat.name && (
                            <span className="text-xs text-gray-200/80 truncate max-w-[12rem]" title={chat.name}>{chat.name}</span>
                          )}
                        </div>
                      ) : (
                        <p className="text-sm leading-relaxed break-words">{chat.message}</p>
                      )}
                    </div>
                    <span className={`text-xs text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity duration-200 font-medium ${isMe ? 'mr-1' : 'ml-1'}`}>
                      {chat.timestamp || ''}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={chatEndRef} />
        </div>
      </div>

      {showEmojiPicker && (
        <div className="bg-gray-800 border-t border-gray-700 px-4 py-3 shadow-2xl shadow-black/50 animate-slide-up">
          <div className="max-w-3xl mx-auto">
            <div className="flex flex-wrap gap-3 justify-start">
              {emojis.map((emoji) => (
                <button
                  key={emoji}
                  onClick={() => handleEmojiClick(emoji)}
                  className="text-2xl p-2 hover:bg-gray-700 rounded-lg transition-all duration-200 hover:scale-125 active:scale-100"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <footer className="bg-gray-900 border-t border-gray-800 px-4 py-3 shadow-2xl shadow-black/50">
        <div className="max-w-3xl mx-auto">
          <div className="flex gap-2 items-end">
            <button
              className="p-2.5 hover:bg-gray-800 rounded-full transition-all duration-200 text-gray-400 hover:text-green-500 hover:scale-110 active:scale-95"
              type="button"
              onClick={handleFileClick}
            >
              <Paperclip className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setShowEmojiPicker(!showEmojiPicker)}
              className={`p-2.5 rounded-full transition-all duration-200 hover:scale-110 active:scale-95 ${
                showEmojiPicker
                  ? 'bg-gray-800 text-green-500'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-green-500'
              }`}
            >
              <Smile className="w-5 h-5" />
            </button>

            <div className="flex-1">
              <div className="relative">
                <input
                  type="text"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Message"
                  className="w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-2xl text-gray-100 placeholder-gray-500 focus:outline-none focus:border-green-600 focus:ring-1 focus:ring-green-600/50 transition-all duration-200 text-sm"
                />
              </div>
            </div>

            {message.trim() ? (
              <button
                type="button"
                onClick={handleSend}
                className="p-2.5 bg-green-600 hover:bg-green-700 rounded-full transition-all duration-200 text-white hover:scale-110 active:scale-95 shadow-lg hover:shadow-xl shadow-green-600/50"
              >
                <Send className="w-5 h-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={isRecording ? stopRecording : startRecording}
                className={`p-2.5 rounded-full transition-all duration-200 hover:scale-110 active:scale-95 flex items-center gap-2 ${
                  isRecording
                    ? 'bg-red-600 text-white shadow-lg shadow-red-700/50'
                    : 'hover:bg-gray-800 text-gray-400 hover:text-green-500'
                }`}
              >
                <Mic className="w-5 h-5" />
                {isRecording && (
                  <span className="text-xs font-semibold">{recordingTime}s</span>
                )}
              </button>
            )}
          </div>
          <input
            type="file"
            accept="image/*"
            ref={fileInputRef}
            className="hidden"
            onChange={handleImageSelected}
          />
        </div>
      </footer>
    </div>
  );
};

export default ChatPage;
