import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_PORTFOLIO,
  type GitHubSyncState,
  type PortfolioPayload,
  type RepositoryItem,
} from '../data/portfolioData';

export interface LivePortfolioState {
  data: PortfolioPayload;
  loading: boolean;
  error: string | null;
  githubBio: string;
  githubRepoCount: number;
  githubDemoCount: number;
  totalStars: number;
  totalForks: number;
  syncState: GitHubSyncState;
  reloadPortfolio: () => Promise<void>;
  refreshGitHub: () => void;
}

export function usePortfolioData(): LivePortfolioState {
  const [data, setData] = useState<PortfolioPayload>(DEFAULT_PORTFOLIO);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [githubBio, setGithubBio] = useState<string>(
    'Software Engineering Student at Muhammad Ali Jinnah University · Learning Web Development, Programming and Open Source'
  );
  const [githubRepoCount, setGithubRepoCount] = useState<number>(8);
  const [githubDemoCount, setGithubDemoCount] = useState<number>(2);
  const [totalStars, setTotalStars] = useState<number>(0);
  const [totalForks, setTotalForks] = useState<number>(0);
  const [syncState, setSyncState] = useState<GitHubSyncState>('syncing');

  const syncDocumentMeta = useCallback((payload: PortfolioPayload) => {
    if (payload.settings.siteTitle) {
      document.title = payload.settings.siteTitle;
    }
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta && payload.settings.siteDescription) {
      descMeta.setAttribute('content', payload.settings.siteDescription);
    }
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle && payload.settings.ogTitle) {
      ogTitle.setAttribute('content', payload.settings.ogTitle);
    }
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc && payload.settings.ogDescription) {
      ogDesc.setAttribute('content', payload.settings.ogDescription);
    }
  }, []);

  const mergeGitHubMetrics = useCallback(
    async (baseProjects: RepositoryItem[], handle: string) => {
      setSyncState('syncing');
      try {
        const cleanHandle = handle.trim() || 'Shayan-SE84';
        const [userRes, reposRes] = await Promise.all([
          fetch(`https://api.github.com/users/${encodeURIComponent(cleanHandle)}`),
          fetch(
            `https://api.github.com/users/${encodeURIComponent(cleanHandle)}/repos?sort=updated&per_page=100`
          ),
        ]);

        if (!userRes.ok || !reposRes.ok) {
          throw new Error('GitHub API unavailable');
        }

        const userData = (await userRes.json()) as { bio?: string };
        const liveRepos = (await reposRes.json()) as Array<{
          name: string;
          stargazers_count?: number;
          forks_count?: number;
          homepage?: string;
        }>;

        if (userData?.bio) {
          setGithubBio(userData.bio);
        }

        if (Array.isArray(liveRepos)) {
          let stars = 0;
          let forks = 0;
          liveRepos.forEach((lr) => {
            stars += lr.stargazers_count || 0;
            forks += lr.forks_count || 0;
          });

          setTotalStars(stars);
          setTotalForks(forks);

          // Update star/fork counts on matching DB projects without overriding admin edits
          setData((prev) => ({
            ...prev,
            projects: prev.projects.map((p) => {
              const match = liveRepos.find((lr) => lr.name === p.name);
              if (!match) return p;
              return {
                ...p,
                stargazers_count: match.stargazers_count ?? p.stargazers_count,
                forks_count: match.forks_count ?? p.forks_count,
              };
            }),
          }));
          setGithubRepoCount(baseProjects.length);
          setGithubDemoCount(baseProjects.filter((r) => Boolean(r.homepage)).length);
          setSyncState('synced');
        } else {
          setSyncState('cached');
        }
      } catch {
        setSyncState('cached');
      }
    },
    []
  );

  const reloadPortfolio = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/portfolio');
      if (!res.ok) throw new Error('Failed to load portfolio');
      const payload = (await res.json()) as PortfolioPayload;
      setData(payload);
      setGithubRepoCount(payload.projects.length);
      setGithubDemoCount(payload.projects.filter((p) => Boolean(p.homepage)).length);
      syncDocumentMeta(payload);
      void mergeGitHubMetrics(payload.projects, payload.settings.githubHandle);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load portfolio');
    } finally {
      setLoading(false);
    }
  }, [mergeGitHubMetrics, syncDocumentMeta]);

  useEffect(() => {
    void reloadPortfolio();
  }, [reloadPortfolio]);

  return {
    data,
    loading,
    error,
    githubBio,
    githubRepoCount,
    githubDemoCount,
    totalStars,
    totalForks,
    syncState,
    reloadPortfolio,
    refreshGitHub: () => {
      void mergeGitHubMetrics(data.projects, data.settings.githubHandle);
    },
  };
}
