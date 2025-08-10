// Transactions / History
const transactionshistoryPage = {
    render: async () => {
        return await DOM.loadHTML('pages/transactions/history.html');
    },
    init: () => {
        console.log('Transactions > History initialized');
    }
};

window.transactionshistoryPage = transactionshistoryPage; 