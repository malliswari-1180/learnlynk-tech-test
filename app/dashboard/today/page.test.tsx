import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import TodayTasksPage from './page';
import * as ReactQuery from '@tanstack/react-query';

// Mock the Supabase client
vi.mock('@/lib/supabase', () => ({
  createClient: () => ({
    from: () => ({
      select: () => ({
        gte: () => ({
          lt: () => ({
            order: () => ({
              data: [],
              error: null
            })
          })
        })
      }),
      update: () => ({
        eq: () => ({
          select: () => ({
            single: () => ({
              data: {},
              error: null
            })
          })
        })
      })
    })
  })
}));

// Mock React Query
vi.mock('@tanstack/react-query', async () => {
  const actual = await vi.importActual('@tanstack/react-query');
  return {
    ...actual,
    useQuery: vi.fn(),
    useMutation: vi.fn(() => ({
      mutate: vi.fn(),
      isPending: false,
    })),
    useQueryClient: vi.fn(() => ({
      invalidateQueries: vi.fn(),
    })),
  };
});

describe('TodayTasksPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state', () => {
    (ReactQuery.useQuery as any).mockReturnValue({
      data: undefined,
      isLoading: true,
      error: null,
    });

    render(<TodayTasksPage />);
    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  it('renders error state', () => {
    (ReactQuery.useQuery as any).mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error('Failed to fetch'),
    });

    render(<TodayTasksPage />);
    expect(screen.getByText(/Failed to fetch/i)).toBeInTheDocument();
  });

  it('renders tasks', () => {
    const mockTasks = [
      {
        id: '1',
        title: 'Call Lead',
        related_id: 'app-1',
        due_at: new Date().toISOString(),
        status: 'pending',
        type: 'call',
        description: 'Discuss program',
      },
    ];

    (ReactQuery.useQuery as any).mockReturnValue({
      data: mockTasks,
      isLoading: false,
      error: null,
    });

    render(<TodayTasksPage />);
    expect(screen.getByText('Call Lead')).toBeInTheDocument();
    expect(screen.getByText('call')).toBeInTheDocument();
  });

  it('handles mark complete', async () => {
    const mockTasks = [
      {
        id: '1',
        title: 'Call Lead',
        related_id: 'app-1',
        due_at: new Date().toISOString(),
        status: 'pending',
        type: 'call',
      },
    ];

    const mutateMock = vi.fn();
    (ReactQuery.useQuery as any).mockReturnValue({
      data: mockTasks,
      isLoading: false,
      error: null,
    });
    (ReactQuery.useMutation as any).mockReturnValue({
      mutate: mutateMock,
    });

    // Mock window.confirm
    const confirmSpy = vi.spyOn(window, 'confirm');
    confirmSpy.mockImplementation(() => true);

    render(<TodayTasksPage />);
    
    const completeButton = screen.getByText('Mark Complete');
    fireEvent.click(completeButton);

    expect(confirmSpy).toHaveBeenCalled();
    expect(mutateMock).toHaveBeenCalledWith('1');
  });
});
