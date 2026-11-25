import { createContext, useContext } from 'react';

export const ContextUtilisateur = createContext(null);

export function useContextUtilisateur() {
    const context = useContext(ContextUtilisateur);
    return context;
}