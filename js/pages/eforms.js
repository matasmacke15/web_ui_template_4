// E-Forms Page
const eformsPage = {
    render: async () => {
        return await DOM.loadHTML('pages/eforms.html');
    },
    init: () => {
        console.log('E-Forms page initialized');
    }
};

window.eformsPage = eformsPage; 