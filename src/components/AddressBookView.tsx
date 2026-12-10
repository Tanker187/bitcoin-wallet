import React, { useState } from 'react';
import {
  Contact,
  Search,
  Plus,
  Send,
  Copy,
  Check,
  Edit2,
  Trash2,
  X,
  UserCheck
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { isValidBitcoinAddress } from '../utils/bitcoinUtils';
import { AddressBookEntry } from '../types';

interface AddressBookViewProps {
  onSendToContact: (address: string, label: string) => void;
}

export const AddressBookView: React.FC<AddressBookViewProps> = ({ onSendToContact }) => {
  const { addressBook, addContact, updateContact, deleteContact } = useWallet();

  const [searchQuery, setSearchQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<AddressBookEntry | null>(null);

  // Form State
  const [labelInput, setLabelInput] = useState('');
  const [addressInput, setAddressInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredContacts = addressBook.filter(
    (c) =>
      c.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.notes && c.notes.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleOpenAddModal = () => {
    setEditingContact(null);
    setLabelInput('');
    setAddressInput('');
    setNotesInput('');
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleOpenEditModal = (c: AddressBookEntry) => {
    setEditingContact(c);
    setLabelInput(c.label);
    setAddressInput(c.address);
    setNotesInput(c.notes || '');
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!labelInput.trim()) {
      setErrorMsg('Please enter a name or label for this contact.');
      return;
    }
    if (!addressInput.trim() || !isValidBitcoinAddress(addressInput)) {
      setErrorMsg('Please enter a valid Bitcoin address.');
      return;
    }

    if (editingContact) {
      updateContact({
        ...editingContact,
        label: labelInput.trim(),
        address: addressInput.trim(),
        notes: notesInput.trim(),
      });
    } else {
      addContact({
        label: labelInput.trim(),
        address: addressInput.trim(),
        notes: notesInput.trim(),
      });
    }

    setModalOpen(false);
  };

  const handleCopyAddress = (id: string, address: string) => {
    navigator.clipboard.writeText(address);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Header Controls */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Contact className="w-5 h-5 text-amber-400" /> Address Book
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">Manage frequently used Bitcoin payment recipients</p>
          </div>

          <button
            onClick={handleOpenAddModal}
            className="flex items-center justify-center space-x-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2.5 rounded-xl shadow-lg shadow-amber-500/20 text-xs transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Contact</span>
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search contacts by name, address, or notes..."
            className="w-full bg-slate-950 text-white text-xs pl-10 pr-4 py-2.5 rounded-xl border border-slate-800 focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* Contacts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredContacts.length === 0 ? (
          <div className="col-span-full bg-slate-900 border border-slate-800 rounded-3xl p-12 text-center text-slate-500 space-y-2">
            <UserCheck className="w-10 h-10 mx-auto stroke-1 text-slate-600" />
            <p className="text-sm">No contacts found in address book.</p>
          </div>
        ) : (
          filteredContacts.map((contact) => (
            <div
              key={contact.id}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 flex flex-col justify-between hover:border-slate-700 transition-all shadow-xl"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center font-bold text-sm">
                      {contact.label.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-white">{contact.label}</h4>
                      <p className="text-[10px] text-slate-400">
                        Added {new Date(contact.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => handleOpenEditModal(contact)}
                      className="p-1.5 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
                      title="Edit Contact"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => deleteContact(contact.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-400 bg-slate-800 hover:bg-rose-500/10 rounded-lg transition-colors"
                      title="Delete Contact"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Address Box */}
                <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-2.5 flex items-center justify-between">
                  <span className="font-mono text-[11px] text-amber-300 break-all select-all">
                    {contact.address}
                  </span>
                  <button
                    onClick={() => handleCopyAddress(contact.id, contact.address)}
                    className="ml-2 p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg shrink-0 transition-colors"
                    title="Copy Address"
                  >
                    {copiedId === contact.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {contact.notes && (
                  <p className="text-xs text-slate-400 italic bg-slate-950/40 p-2 rounded-lg border border-slate-800/40">
                    "{contact.notes}"
                  </p>
                )}
              </div>

              {/* Quick Send Button */}
              <button
                onClick={() => onSendToContact(contact.address, contact.label)}
                className="w-full bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-amber-400 font-bold py-2 px-3 rounded-xl border border-amber-500/20 text-xs flex items-center justify-center space-x-1.5 transition-all"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Bitcoins to {contact.label.split(' ')[0]}</span>
              </button>
            </div>
          ))
        )}
      </div>

      {/* Add/Edit Contact Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-6 shadow-2xl relative">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-6 right-6 p-2 text-slate-400 hover:text-white bg-slate-800 rounded-full"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <h3 className="text-lg font-bold text-white">
                {editingContact ? 'Edit Contact' : 'Add New Contact'}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">Save Bitcoin addresses with custom labels</p>
            </div>

            <form onSubmit={handleSaveContact} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Name / Label</label>
                <input
                  type="text"
                  value={labelInput}
                  onChange={(e) => setLabelInput(e.target.value)}
                  placeholder="e.g. Alice's Wallet"
                  className="w-full bg-slate-950 text-white text-xs px-3.5 py-2.5 rounded-xl border border-slate-800 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Bitcoin Address</label>
                <input
                  type="text"
                  value={addressInput}
                  onChange={(e) => setAddressInput(e.target.value)}
                  placeholder="bc1q... or 1... or 3..."
                  className="w-full bg-slate-950 text-white font-mono text-xs px-3.5 py-2.5 rounded-xl border border-slate-800 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Notes (Optional)</label>
                <input
                  type="text"
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  placeholder="e.g. Hardware wallet address"
                  className="w-full bg-slate-950 text-white text-xs px-3.5 py-2.5 rounded-xl border border-slate-800 focus:outline-none focus:border-amber-500"
                />
              </div>

              {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}

              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg"
                >
                  Save Contact
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
