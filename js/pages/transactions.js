// Transactions Page
const transactionsPage = {
    render: async () => {
        return await DOM.loadHTML('pages/transactions.html');
    },
    init: () => {
        console.log('Transactions page initialized');
    }
};

window.transactionsPage = transactionsPage; 