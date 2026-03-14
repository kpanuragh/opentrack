/**
 * Finances page
 * Lists and manages financial transactions
 */

import { useState, useEffect } from 'react';
import { Layout } from '../components/Layout';
import { Card, CardBody } from '../components/Card';
import { Button } from '../components/Button';
import financeService from '../services/financeService';
import type { Finance } from '../types';
import { formatDate, formatCurrency } from '../utils/format';
import { Edit2, Trash2, Plus } from 'lucide-react';

export function Finances() {
  const [finances, setFinances] = useState<Finance[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [typeFilter, setTypeFilter] = useState<'expense' | 'income' | undefined>(undefined);

  useEffect(() => {
    loadFinances();
  }, [typeFilter]);

  const loadFinances = async () => {
    try {
      setIsLoading(true);
      setError('');
      const data = await financeService.getFinances({ type: typeFilter });
      setFinances(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load finances');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (financeId: number) => {
    if (window.confirm('Are you sure you want to delete this transaction?')) {
      try {
        await financeService.deleteFinance(financeId);
        setFinances(finances.filter((f) => f.id !== financeId));
      } catch (err: any) {
        setError(err.message || 'Failed to delete transaction');
      }
    }
  };

  const totalIncome = finances
    .filter((f) => f.type === 'income')
    .reduce((sum, f) => sum + parseFloat(f.amount), 0);

  const totalExpense = finances
    .filter((f) => f.type === 'expense')
    .reduce((sum, f) => sum + parseFloat(f.amount), 0);

  return (
    <Layout title="Finances">
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardBody>
            <p className="text-gray-600 text-sm">Total Income</p>
            <p className="text-2xl font-bold text-green-600 mt-2">
              {formatCurrency(totalIncome)}
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <p className="text-gray-600 text-sm">Total Expenses</p>
            <p className="text-2xl font-bold text-red-600 mt-2">
              {formatCurrency(totalExpense)}
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <p className="text-gray-600 text-sm">Net</p>
            <p
              className={`text-2xl font-bold mt-2 ${
                totalIncome - totalExpense >= 0 ? 'text-green-600' : 'text-red-600'
              }`}
            >
              {formatCurrency(totalIncome - totalExpense)}
            </p>
          </CardBody>
        </Card>
      </div>

      {/* Header with Create Button */}
      <div className="mb-6 flex justify-between items-center">
        <div className="space-x-2">
          <button
            onClick={() => setTypeFilter(undefined)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              typeFilter === undefined
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setTypeFilter('income')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              typeFilter === 'income'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Income
          </button>
          <button
            onClick={() => setTypeFilter('expense')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              typeFilter === 'expense'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            Expenses
          </button>
        </div>
        <Button variant="primary" className="flex items-center space-x-2">
          <Plus size={20} />
          <span>New Transaction</span>
        </Button>
      </div>

      {/* Transactions List */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : finances.length > 0 ? (
        <div className="space-y-4">
          {finances.map((finance) => (
            <Card key={finance.id} hover>
              <CardBody className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {finance.description || finance.vendor_or_client || 'Transaction'}
                      </h3>
                      <span
                        className={`inline-block px-3 py-1 text-xs font-semibold rounded-full ${
                          finance.type === 'income'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {finance.type}
                      </span>
                      <span className="inline-block px-3 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                        {finance.category}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <p className="text-xs text-gray-600">Amount</p>
                        <p
                          className={`text-sm font-bold mt-1 ${
                            finance.type === 'income' ? 'text-green-600' : 'text-red-600'
                          }`}
                        >
                          {finance.type === 'income' ? '+' : '-'}
                          {formatCurrency(finance.amount)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-600">Date</p>
                        <p className="text-sm font-medium text-gray-900 mt-1">
                          {formatDate(finance.transaction_date)}
                        </p>
                      </div>

                      {finance.vendor_or_client && (
                        <div>
                          <p className="text-xs text-gray-600">Vendor/Client</p>
                          <p className="text-sm font-medium text-gray-900 mt-1">
                            {finance.vendor_or_client}
                          </p>
                        </div>
                      )}

                      {finance.is_recurring && (
                        <div>
                          <p className="text-xs text-gray-600">Recurring</p>
                          <p className="text-sm font-medium text-gray-900 mt-1">
                            {finance.recurring_frequency}
                          </p>
                        </div>
                      )}
                    </div>

                    {finance.tags && finance.tags.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {finance.tags.map((tag, idx) => (
                          <span
                            key={idx}
                            className="inline-block px-2 py-1 text-xs bg-orange-50 text-orange-700 rounded"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex space-x-2 ml-4">
                    <Button variant="outline" size="sm">
                      <Edit2 size={16} />
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleDelete(finance.id)}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardBody className="text-center py-12">
            <p className="text-gray-600 mb-4">No transactions found</p>
            <Button variant="primary">Add your first transaction</Button>
          </CardBody>
        </Card>
      )}
    </Layout>
  );
}
