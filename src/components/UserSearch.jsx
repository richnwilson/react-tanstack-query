import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { FaGithubAlt } from 'react-icons/fa'
import axios from 'axios'

const UserSearch = () => {
  const [state, setState] = useState({ userName: '', submittedUserName: '' })
  const { userName, submittedUserName } = state

  const handleSubmit = (e) => {
    e.preventDefault()
    setState((p) => ({ ...p, submittedUserName: userName.trim() }))
  }

  const {
    data = [],
    isLoading,
    isError,
    error,
  } = useQuery({
    // Every time userName changes runs queryFn - like useEffect
    queryKey: ['users', submittedUserName],
    retry: (failureCount, error) => {
      // Don't retry if it's a 404 Not Found
      if (error.response?.status === 404) return false
      // Otherwise, retry up to 2 times
      return failureCount < 1
    },
    queryFn: async () => {
      try {
        const { data } = await axios(
          `${import.meta.env.VITE_GITHUB_API_URL}/users/${submittedUserName}`,
          { timeout: 500 },
        )
        return data
      } catch (e) {
        throw new Error('No user found')
      }
    },
    // Doesn't run on mount
    enabled: !!submittedUserName,
  })

  return (
    <>
      <form onSubmit={handleSubmit} className='form'>
        <input
          type='text'
          placeholder='Enter GitHub username ...'
          value={userName}
          onChange={(e) =>
            setState((p) => ({ ...p, userName: e.target.value }))
          }
        />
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
        )}
      </form>
    </>
  )
}

export default UserSearch
