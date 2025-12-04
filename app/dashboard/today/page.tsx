// File: src/app/dashboard/today/page.tsx

'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createClient } from '@/lib/supabase';
import { useState } from 'react';

interface Task {
  id: string;
  title: string;
  related_id: string;
  due_at: string;
  status: string;
  type: string;
  description?: string;
}

export default function TodayTasksPage() {
  const queryClient = useQueryClient();
  const supabase = createClient();
  const [error, setError] = useState<string | null>(null);

  // =====================================================
  // FETCH TASKS DUE TODAY
  // =====================================================
  const { data: tasks, isLoading, error: queryError } = useQuery({
    queryKey: ['tasks-today'],
    queryFn: async () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .gte('due_at', today.toISOString())
        .lt('due_at', tomorrow.toISOString())
        .order('due_at', { ascending: true });

      if (error) throw error;
      return data as Task[];
    },
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // =====================================================
  // MUTATION: MARK TASK COMPLETE
  // =====================================================
  const markCompleteMutation = useMutation({
    mutationFn: async (taskId: string) => {
      const { data, error } = await supabase
        .from('tasks')
        .update({ 
          status: 'completed',
          completed_at: new Date().toISOString()
        })
        .eq('id', taskId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      // Invalidate and refetch tasks
      queryClient.invalidateQueries({ queryKey: ['tasks-today'] });
      setError(null);
    },
    onError: (error: Error) => {
      setError(`Failed to mark task complete: ${error.message}`);
    },
  });

  // =====================================================
  // HANDLERS
  // =====================================================
  const handleMarkComplete = (taskId: string) => {
    if (confirm('Mark this task as complete?')) {
      markCompleteMutation.mutate(taskId);
    }
  };

  // =====================================================
  // FORMAT DATE
  // =====================================================
  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  // =====================================================
  // RENDER
  // =====================================================
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Tasks Due Today</h1>
        <p className="text-gray-600 mt-2">
          {new Date().toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}
        </p>
      </div>

      {/* ERROR STATE */}
      {(error || queryError) && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          <p className="font-semibold">Error</p>
          <p>{error || (queryError as Error).message}</p>
        </div>
      )}

      {/* LOADING STATE */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Loading tasks...</span>
        </div>
      )}

      {/* EMPTY STATE */}
      {!isLoading && tasks && tasks.length === 0 && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-8 text-center">
          <p className="text-gray-600 text-lg">🎉 No tasks due today!</p>
          <p className="text-gray-500 mt-2">Enjoy your day.</p>
        </div>
      )}

      {/* TASKS TABLE */}
      {!isLoading && tasks && tasks.length > 0 && (
        <div className="bg-white shadow-md rounded-lg overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Task Title
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Application ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Due Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {tasks.map((task) => (
                <tr key={task.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {task.title}
                    </div>
                    {task.description && (
                      <div className="text-sm text-gray-500">{task.description}</div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                      {task.type}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-mono">
                    {task.related_id.substring(0, 8)}...
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {formatTime(task.due_at)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        task.status === 'completed'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}
                    >
                      {task.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    {task.status !== 'completed' && (
                      <button
                        onClick={() => handleMarkComplete(task.id)}
                        disabled={markCompleteMutation.isPending}
                        className="text-blue-600 hover:text-blue-900 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {markCompleteMutation.isPending ? 'Updating...' : 'Mark Complete'}
                      </button>
                    )}
                    {task.status === 'completed' && (
                      <span className="text-green-600">✓ Done</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* STATS */}
      {!isLoading && tasks && (
        <div className="mt-4 text-sm text-gray-600">
          Total tasks: {tasks.length} | 
          Pending: {tasks.filter(t => t.status !== 'completed').length} | 
          Completed: {tasks.filter(t => t.status === 'completed').length}
        </div>
      )}
    </div>
  );
}