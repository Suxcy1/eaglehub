document.addEventListener('DOMContentLoaded', async () => {

    const auth = firebase.auth();


    let userId;



    // if (!userId) {
    //     alert('User not authenticated!');
    //     window.location.href = '/login';


    // }

    auth.onAuthStateChanged(async (user) => {

        if (user) {
            userId = user.uid;
            console.log("loading");
            console.log(user.uid);
            console.log(userId);
            const chatsSnapshot = await firebase.database().ref(`Users/${userId}/chats`).once('value');
            // const chats = chatsSnapshot.val() || {};

            // for (let id in chats) {
            //     const chat = chats[id];
            //     console.log(chat.chatId);
            //     console.log(chat.messageId);
            //     loadMessages(chat.chatId)
            // }
            retrieveData(userId)

        } else {

            userId = localStorage.getItem('chatUserId');
        }
    });

    const urlParams = new URLSearchParams(window.location.search);
    const key = urlParams.get('productId');

    function retrieveData(userId) {
        const dbRef = firebase.database().ref(`Services/Messages/${userId}`);

        dbRef.on('value', (snapshot) => {
            const chatsContainer = document.getElementById('chatList');
            chatsContainer.innerHTML = '';
            // console.log(snapshot.val());


            snapshot.forEach((chatSnapshot) => {

                // console.log(chatSnapshot.val());

                const messageId = chatSnapshot.key;


                const messagesRef = chatSnapshot.ref;

                // Get last message
                messagesRef.limitToLast(1).once('value', (lastMessageSnapshot) => {

                    const lastMessage = lastMessageSnapshot.val();
                    const lastMessageKey = Object.keys(lastMessage)[0];

                    const lastMessageText = lastMessage[lastMessageKey].text || 'No messages';

                    // Count unread messages using Firebase query
                    messagesRef.orderByChild('status')
                        .equalTo('New')
                        .once('value', (unreadSnapshot) => {
                            const unreadCount = unreadSnapshot.exists() ? unreadSnapshot.numChildren() : 0;
                            createChatElement(messageId, lastMessageText, unreadCount);
                        });
                });
            });
        });
    }

    function createChatElement(messageId, lastMessage, unreadCount) {
        const chatElement = document.createElement('div');
        chatElement.className = 'chat-item';

        chatElement.innerHTML = `
        <div class="chat-info">
            <div class="chat-id">${messageId}</div>
            <div class="last-message">${lastMessage}</div>
        </div>
        ${unreadCount > 0 ? `<div class="unread-count">${unreadCount}</div>` : ''}
    `;

        chatElement.addEventListener('click', () => {
            // Implement chat opening logic
            // console.log('Opening chat:', chatId);
            window.location.href = `messages.html?messageId=${messageId}&productId=${key}`;
        });

        document.getElementById('chatList').appendChild(chatElement);
    }

    document.getElementById('newChatBtn').addEventListener('click', () => {
        // const newChatId = `message${Date.now()}`;
        // const newChatRef = dbRef.child(newChatId);
        // newChatRef.child('messages').push().set({
        //     message: 'Chat started',
        //     timestamp: firebase.database.ServerValue.TIMESTAMP,
        //     status: 'new'
        // });

        window.location.href = `messages.html?productId=${key}`;
    });

});