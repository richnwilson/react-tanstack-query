import { useState, useEffect } from 'react'
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'

import {
  FaGithubAlt,
  FaUser,
  FaClock,
  FaUserPlus,
  FaUserMinus,
  FaRegTimesCircle,
} from 'react-icons/fa'
import {
  getGitHubUser,
  searchGitHubUser,
  checkIfFollowingUserGitHub,
  followUser,
  unFollowUser,
} from '../api/github'
import { useDebounce } from 'use-debounce'

const UserSearch = () => {
  const [state, setState] = useState(() => {
    const stored = localStorage.getItem('recentusers')
    return {
      userName: '',
      submittedUserName: '',
      recentUsers: stored ? JSON.parse(stored) : [],
      showSuggestions: false,
    }
  })
  const { userName, submittedUserName, recentUsers, showSuggestions } = state

  const [debounceUserName] = useDebounce(userName, 300)

  const handleSubmit = (e) => {
    e.preventDefault()
    const userTrimmed = userName.trim()
    if (!userTrimmed) return
    setState((p) => ({
      ...p,
      submittedUserName: userTrimmed,
      recentUsers: [...new Set([userTrimmed, ...p.recentUsers])].slice(0, 5),
    }))
  }

  // Query to fetch specific user
  const { data, isLoading, isError, error, refetch } = useQuery({
    // Every time userName changes runs queryFn - like useEffect
    queryKey: ['users', submittedUserName],
    retry: (failureCount, error) => {
      // Don't retry if it's a 404 Not Found
      if (error.response?.status === 404) return false
      // Otherwise, retry up to 2 times
      return failureCount < 1
    },
    queryFn: () => getGitHubUser(submittedUserName),
    // Doesn't run on mount
    enabled: !!submittedUserName,
  })

  // Query to fetch suggested users
  const { data: suggestions } = useQuery({
    // Every time userName changes runs queryFn - like useEffect
    queryKey: ['suggestions', debounceUserName],
    queryFn: () => searchGitHubUser(debounceUserName),
    // Doesn't run on mount
    enabled: debounceUserName.length > 1,
  })
  const { data: isfollowing, refetch: refetchFollowing } = useQuery({
    // Every time userName changes runs queryFn - like useEffect
    queryKey: ['follow-status', userName],
    queryFn: () => checkIfFollowingUserGitHub(userName),
    // Doesn't run on mount
    enabled: !!userName,
  })
  // Pre-fetch to get data on hover over recent searches user. This will speed up potential data call
  const queryClient = useQueryClient()

  // Mutation to follow user
  const followMutation = useMutation({
    mutationFn: () => followUser(userName),
    onSuccess: () => {
      refetchFollowing()
      toast.success(`Now following - ${userName}`)
    },
    onError: (e) => {
      toast.error(e.message)
    },
  })

  // Mutation to unfollow user
  const UnFollowMutation = useMutation({
    mutationFn: () => unFollowUser(userName),
    onSuccess: () => {
      refetchFollowing()
      toast.success(`Now unfollowing - ${userName}`)
    },
    onError: (e) => {
      console.log(e.message)
    },
  })

  const handleClearClick = () => {
    setState((p) => ({
      ...p,
      userName: '',
    }))
  }

  const handleFollow = () => {
    if (!isfollowing) followMutation.mutate()
    if (isfollowing) UnFollowMutation.mutate()
  }

  useEffect(() => {
    localStorage.setItem('recentusers', JSON.stringify(recentUsers))
  }, [recentUsers])

  return (
    <>
      <form onSubmit={handleSubmit} className='form'>
        <div className='dropdown-wrapper'>
          <input
            type='text'
            placeholder='Enter GitHub username ...'
            value={userName}
            onChange={(e) =>
              setState((p) => ({
                ...p,
                userName: e.target.value,
                showSuggestions:
                  e.target.value.trim().length > 1 ? true : false,
              }))
            }
          />
          {userName.length > 0 && (
            <FaRegTimesCircle className='clear' onClick={handleClearClick} />
          )}
          {showSuggestions && suggestions?.length > 0 && (
            <ul className='suggestions'>
              {suggestions.map((i) => (
                <li
                  key={i.login}
                  onClick={() => {
                    setState((p) => ({
                      ...p,
                      userName: i.login,
                      showSuggestions: false,
                      recentUsers: [
                        ...new Set([i.login, ...p.recentUsers]),
                      ].slice(0, 5),
                      submittedUserName:
                        p.submittedUserName !== i.login ? i.login : refetch(),
                    }))
                  }}
                >
                  <img src={i.avatar_url} alt={i.user} className='avatar-xs' />
                  {i.login}
                </li>
              ))}
            </ul>
          )}
        </div>
        <button type='submit'>Search</button>

        {isLoading && <p className='status'>Loading ...</p>}
        {isError && (
          <p class='status error'>{error?.message || 'Unknown error'}</p>
        )}
        {data && (
          <div className='usercard'>
            <img src={data.avatar_url} alt={data.name} className='avatar' />
            <h2>{data.name || data.login}</h2>
            <p className='bio'>{data.bio}</p>
            <div className='user-card-buttons'>
              <button
                disabled={
                  followMutation.isPending || UnFollowMutation.isPending
                }
                onClick={handleFollow}
                className={`follow-btn ${isfollowing ? 'following' : ''}`}
              >
                {isfollowing ? (
                  <>
                    <FaUserMinus className='follow-icon' />
                    Following
                  </>
                ) : (
                  <>
                    <FaUserPlus className='follow-icon' />
                    Follow User
                  </>
                )}
              </button>
              <a
                href={data.html_url}
                className='profile-btn'
                target='_blank'
                rel='noopener noreferrer'
              >
                <FaGithubAlt />
                View GitHub profile →
              </a>
            </div>
          </div>
        )}
        {recentUsers.length > 0 && (
          <div className='recent-searches'>
            <div className='recent-header'>
              <FaClock />
              <h3>Recent Searches</h3>
            </div>
            <ul>
              {recentUsers.map((i) => (
                <li key={i}>
                  <button
                    onClick={() => {
                      setState((p) => ({
                        ...p,
                        userName: i,
                        submittedUserName: i,
                      }))
                    }}
                    onMouseEnter={() => {
                      queryClient.prefetchQuery({
                        queryKey: ['users', i],
                        queryFn: () => getGitHubUser(i),
                      })
                    }}
                  >
                    <FaUser className='user-icon' />
                    {i}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </form>
    </>
  )
}

export default UserSearch
