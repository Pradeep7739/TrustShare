import { useState, useEffect } from 'react';
import io from 'socket.io-client';
import axios from 'axios';
import { useSelector } from 'react-redux';
import { Send } from 'lucide-react';

const socket = io('http://localhost:5000');

const Chat = () => {
  const { user } = useSelector((state) => state.auth);
  const [messages, setMessages] = useState([]);
  const [currentMessage, setCurrentMessage] = useState('');
  
  // Mocking a single chat room for phase 2 demo
  const chatId = 'trustshare-global-chat'; 

  useEffect(() => {
    if (!user) return;
    
    socket.emit('join_chat', chatId);

    socket.on('receive_message', (data) => {
      setMessages((prev) => {
        // Prevent duplicates locally if sender
        const exists = prev.find(m => m._id === data._id);
        if (exists) return prev;
        return [...prev, data];
      });
    });

    const fetchMessages = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${user.token}` }};
        const { data } = await axios.get(`http://localhost:5000/api/messages/${chatId}`, config);
        setMessages(data);
      } catch (error) {
        console.error(error);
      }
    };
    fetchMessages();

    return () => socket.off('receive_message');
  }, [user]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (currentMessage.trim() && user) {
      const messageData = {
        chatId,
        content: currentMessage,
      };

      try {
        const config = { headers: { Authorization: `Bearer ${user.token}` }};
        const { data } = await axios.post('http://localhost:5000/api/messages', messageData, config);
        
        socket.emit('send_message', data);
        setCurrentMessage('');
      } catch (err) {
        console.error(err);
      }
    }
  };

  if (!user) return <div className="flex justify-center items-center h-[60vh] text-xl font-bold text-gray-500">Please Login to Access Chat.</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 h-[calc(100vh-80px)] flex flex-col">
      <div className="bg-white flex-grow rounded-3xl shadow-sm border border-gray-100 flex flex-col overflow-hidden">
        <div className="bg-gray-50 border-b border-gray-100 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-xl text-gray-900">Community Support Chat</h2>
            <p className="text-sm text-green-600 font-medium flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-500 block"></span> Connected
            </p>
          </div>
        </div>
        
        <div className="flex-grow p-6 overflow-y-auto flex flex-col gap-4 bg-gray-50/50">
          {messages.map((msg, index) => (
            <div key={index} className={`flex max-w-[80%] ${msg.sender?._id === user._id ? 'ml-auto justify-end' : 'mr-auto justify-start'}`}>
              <div className={`p-4 rounded-2xl ${msg.sender?._id === user._id ? 'bg-brand text-white rounded-tr-none' : 'bg-white border border-gray-100 shadow-sm text-gray-800 rounded-tl-none'}`}>
                {msg.sender?._id !== user._id && <p className="text-xs text-primary-600 font-bold mb-1">{msg.sender?.name || 'Anonymous'}</p>}
                <p>{msg.content}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 bg-white border-t border-gray-100">
          <form onSubmit={sendMessage} className="flex gap-2">
            <input 
              type="text" 
              value={currentMessage} 
              onChange={(e) => setCurrentMessage(e.target.value)}
              placeholder="Type your message..." 
              className="flex-grow px-4 py-3 rounded-full border border-gray-200 outline-none focus:border-brand focus:ring-1 focus:ring-brand transition"
            />
            <button type="submit" className="bg-brand text-white w-12 h-12 flex items-center justify-center rounded-full hover:bg-brand-hover shadow-md transition transform hover:scale-105">
              <Send className="w-5 h-5 -ml-1" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
export default Chat;
