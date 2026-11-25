import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { ToastContainer } from 'react-toastify';
import FournisseurUtilisateur from './components/FournisseurUtilisateur.jsx';

import './index.css';
import App from './App.jsx';

createRoot(
    document.getElementById('root')
).render(
    <StrictMode>
        <BrowserRouter>
            <FournisseurUtilisateur>
                <App />
                {/* affiche les messages toast.success / toast.error de toute l'application */}
                <ToastContainer />
            </FournisseurUtilisateur>
        </BrowserRouter>
    </StrictMode>
);