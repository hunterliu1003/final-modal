/** Stands in for your server, which knows everybody but one. */
export async function signIn(email: string, _password: string) {
  await new Promise(resolve => setTimeout(resolve, 700))
  if (email === 'nobody@example.com')
    throw new Error('We do not know this address.')
}
