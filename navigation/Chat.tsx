import React, { useState, useRef } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  SafeAreaView, 
  StatusBar,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import tw from 'twrnc';
import { ArrowLeft, Send } from 'lucide-react-native';
import { WebView } from "react-native-webview";
import { 
  ChevronLeft
} from 'lucide-react-native';


const Chat = ({ navigation }) => {
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const scrollViewRef = useRef();

  const sendMessage = () => {
    if (message.trim()) {
      const newMessages = [...messages, { text: message, sender: 'user' }];
      setMessages(newMessages);
      setMessage('');
      
      // Simulate response after a short delay
      setTimeout(() => {
        setMessages(prev => [...prev, { 
          text: "Thank you for your message. Our support team will assist you shortly.", 
          sender: 'support' 
        }]);
        
        // Scroll to bottom after new message
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 1000);

      // Scroll to bottom immediately after user sends message
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  };

  const chatbotHTML = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
            body, html {
                margin: 0;
                padding: 0;
                height: 100%;
                overflow: hidden;
            }
            iframe {
                width: 100%;
                height: 100%;
                border: none;
            }
            .text-zinc-500 {
                display: none;
            }
        </style>
      </head>
      <body>
        <iframe
            src="https://www.chatbase.co/chatbot-iframe/MNo8qaCfOEwRrIrWvPmuf"
            width="100%"
            style="height: 100%; min-height: 700px"
            frameborder="0"
        ></iframe>
      </body>
    </html>
  `;


  return (
    <SafeAreaView style={tw`flex-1 bg-[#1a1a1a]`}>
      <StatusBar barStyle="light-content" />
      <View style={tw`flex-row items-center py-2 px-4`}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ChevronLeft size={24} color="#ffe5b6" />
        </TouchableOpacity>
        <Text style={tw`text-[#ffe5b6] text-xl font-bold ml-2`}>Chat with us</Text>
        </View>
      <WebView
          source={{ html: chatbotHTML }}
          style={tw`text-[#1a1a1a] text-xl flex-1 font-bold m-2 rounded-xl`}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          startInLoadingState={true}
          scalesPageToFit={true}
        />
      
    </SafeAreaView>
  );
};

export default Chat;