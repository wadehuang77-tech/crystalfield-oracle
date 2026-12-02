import React from 'react';
import {createRoot} from 'react-dom/client';
import {AuthContext} from './contexts/AuthContext';
import {useSingleCardGate} from './hooks/useSingleCardGate';
import {useMultiSpreadGate} from './hooks/useMultiSpreadGate';
export function mount(multi){const root=createRoot(document.body.appendChild(document.createElement('div')));const picks=[{card_key:'test',position:1}];function Test({signed}){const r=multi?useMultiSpreadGate({spreadId:'tarot_three',picks:signed?null:picks,enabled:!signed}):useSingleCardGate({spreadId:'tarot_single',cardKey:'test',enabled:!signed});return <pre id="hook-test">{JSON.stringify(r)}</pre>;}window.renderTest=(user)=>root.render(<AuthContext.Provider value={{user,loading:false}}><Test signed={!!user}/></AuthContext.Provider>);window.renderTest(null);}
