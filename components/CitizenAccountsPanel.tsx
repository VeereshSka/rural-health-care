import React, { useCallback, useEffect, useState } from 'react';
import { Users, Mail, Phone, RefreshCw, Download } from 'lucide-react';
import type { CitizenAccount } from '../types';
import { getCitizenAccounts, subscribeToCitizenAccounts } from '../lib/citizenAccounts';
import { authApi } from '../services/api';

const formatDate = (isoDate: string) => {
  try {
    return new Date(isoDate).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return isoDate;
  }
};

const CitizenAccountsPanel: React.FC = () => {
  const [accounts, setAccounts] = useState<CitizenAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<'backend' | 'local'>('local');

  const hydrateFromLocal = useCallback(() => {
    const cached = getCitizenAccounts();
    setAccounts(cached);
    setSource('local');
  }, []);

  const loadFromBackend = useCallback(async () => {
    setIsLoading(true);
    try {
      const users = await authApi.getUsers();
      const citizens: CitizenAccount[] = users
        .filter((user) => user.role === 'citizen')
        .map((user) => ({
          id: String(user.id),
          name: user.name,
          email: user.email,
          phone: user.phone,
          createdAt: user.createdAt || new Date().toISOString(),
        }))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setAccounts(citizens);
      setSource('backend');
      setError(null);
    } catch (err) {
      console.warn('Falling back to local citizen accounts', err);
      hydrateFromLocal();
      setError('HQ server unreachable — showing cached sign-ups.');
    } finally {
      setIsLoading(false);
    }
  }, [hydrateFromLocal]);

  const handleExport = useCallback(() => {
    if (accounts.length === 0) return;
    const header = 'Name,Email,Phone,Joined\n';
    const rows = accounts
      .map((account) => [account.name, account.email, account.phone ?? '', account.createdAt].map((value) => `"${value?.replace?.(/"/g, '""') ?? ''}"`).join(','))
      .join('\n');
    const csv = `${header}${rows}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `citizen-accounts-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }, [accounts]);

  useEffect(() => {
    loadFromBackend();
  }, [loadFromBackend]);

  useEffect(() => {
    const unsubscribe = subscribeToCitizenAccounts(() => {
      if (source === 'backend') {
        loadFromBackend();
      } else {
        hydrateFromLocal();
      }
    });
    return unsubscribe;
  }, [hydrateFromLocal, loadFromBackend, source]);

  return (
    <section className="bg-white dark:bg-gray-900 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-800">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 dark:border-gray-800 px-6 py-4">
        <div>
          <p className="text-xs uppercase tracking-[0.4em] text-gray-400">Citizen Accounts</p>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white">Village app sign-ups</h3>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={loadFromBackend}
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-full border border-gray-200 dark:border-gray-700 px-3 py-1 text-sm text-gray-600 dark:text-gray-200 hover:border-sky-400 hover:text-sky-500 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            Sync
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={accounts.length === 0}
            className="inline-flex items-center gap-2 rounded-full border border-gray-200 dark:border-gray-700 px-3 py-1 text-sm text-gray-600 dark:text-gray-200 hover:border-emerald-400 hover:text-emerald-500 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <span className="inline-flex items-center gap-2 rounded-full bg-sky-50 text-sky-600 border border-sky-100 px-3 py-1 text-sm dark:bg-sky-900/20 dark:text-sky-200 dark:border-sky-900">
            <Users className="h-4 w-4" />
            {accounts.length}
          </span>
        </div>
      </header>
      <div className="flex items-center justify-between px-6 py-2 text-xs text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-gray-800">
        <span>Source: {source === 'backend' ? 'HQ database' : 'Local cache'}</span>
        {error && <span className="text-amber-600 dark:text-amber-300">{error}</span>}
      </div>
      {isLoading ? (
        <div className="px-6 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
          Syncing citizen roster...
        </div>
      ) : accounts.length === 0 ? (
        <div className="px-6 py-8 text-sm text-gray-500 dark:text-gray-400">
          No citizen accounts have been created from the app yet. As soon as someone registers, details will appear here.
        </div>
      ) : (
        <ul className="divide-y divide-gray-100 dark:divide-gray-800">
          {accounts.slice(0, 6).map((account) => (
            <li key={account.id} className="px-6 py-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{account.name}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Joined {formatDate(account.createdAt)}</p>
              </div>
              <div className="flex flex-col gap-1 text-sm text-gray-700 dark:text-gray-300">
                <span className="inline-flex items-center gap-2"><Mail className="h-4 w-4 text-gray-400" />{account.email}</span>
                {account.phone && (
                  <span className="inline-flex items-center gap-2"><Phone className="h-4 w-4 text-gray-400" />{account.phone}</span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default CitizenAccountsPanel;
