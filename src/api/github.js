import axios from 'axios'
export const getGitHubUser = async (user) => {
  try {
    const { data } = await axios(
      `${import.meta.env.VITE_GITHUB_API_URL}/users/${user}`,
      { timeout: 500 },
    )
    return data
  } catch (e) {
    throw new Error('No user found')
  }
}

export const searchGitHubUser = async (query) => {
  try {
    const { data: { items = [] } = {} } = await axios(
      `${import.meta.env.VITE_GITHUB_API_URL}/search/users?q=${query}&per_page=5`,
      { timeout: 500 },
    )
    return items
  } catch (e) {
    throw new Error('No user found')
  }
}

export const checkIfFollowingUserGitHub = async (user) => {
  try {
    const { status } = ({} = await axios(
      `${import.meta.env.VITE_GITHUB_API_URL}/user/following/${user}`,
      {
        headers: {
          Authorization: `Bearer ${import.meta.env.VITE_GITHUB_TOKEN}`,
          Accept: 'application/vnd.github+json',
        },
      },
    ))
    if (status === 204) return true
    return false
  } catch (e) {
    if (e.status === 404) return false
    throw new Error('No following information available')
  }
}

export const followUser = async (user) => {
  try {
    const { status } = ({} = await axios.put(
      `${import.meta.env.VITE_GITHUB_API_URL}/user/following/${user}`,
      null,
      {
        headers: {
          Authorization: `Bearer ${import.meta.env.VITE_GITHUB_TOKEN}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
        },
      },
    ))
    return true
  } catch (e) {
    if (e.status === 404) return false
    throw new Error('No following information available')
  }
}

export const unFollowUser = async (user) => {
  try {
    const { status } = ({} = await axios.delete(
      `${import.meta.env.VITE_GITHUB_API_URL}/user/following/${user}`,
      {
        headers: {
          Authorization: `Bearer ${import.meta.env.VITE_GITHUB_TOKEN}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
        },
      },
    ))
    return true
  } catch (e) {
    if (e.status === 404) return false
    throw new Error('No following information available')
  }
}
