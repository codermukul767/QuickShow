import React from 'react'
import AdminNavbar from '../../components/admin/AdminNavbar'
import AdminSidebar from '../../components/admin/AdminSidebar'
import { Outlet } from 'react-router-dom'
import { useAppContext } from '../../context/appContext'
import Loading from '../../components/Loading'

const Layout = () => {
  const { isAdmin, isAdminChecked, adminCheckError } = useAppContext()

  if (!isAdminChecked) return <Loading />

  if (!isAdmin) {
    const normalizedAdminCheckError = String(adminCheckError || '').toLowerCase()
    const clerkVerificationFailed = normalizedAdminCheckError.includes('clerk')
      || normalizedAdminCheckError.includes('session')
      || normalizedAdminCheckError.includes('sign out and sign back in')
      || normalizedAdminCheckError.includes('same clerk instance')

    return (
      <main className='flex min-h-screen items-center justify-center px-6'>
        <section className='max-w-xl rounded-xl border border-primary/20 bg-white/5 p-8 text-center'>
          <h1 className='text-2xl font-semibold'>
            {clerkVerificationFailed ? 'Could not verify Clerk account' : 'Admin access required'}
          </h1>
          {clerkVerificationFailed ? (
            <p className='mt-3 text-gray-300'>
              Confirm the client publishable key and server secret key belong to the same Clerk instance. Then sign out and sign back in before reopening the dashboard.
            </p>
          ) : (
            <>
              <p className='mt-3 text-gray-300'>
                This signed-in account is not configured as an administrator.
              </p>
              <p className='mt-2 text-sm text-gray-400'>
                In Clerk, set this user&apos;s private metadata to <code className='text-primary'>{"{ \"role\": \"admin\" }"}</code>, then refresh this page.
              </p>
            </>
          )}
          {adminCheckError && <p role='alert' className='mt-4 text-sm text-red-300'>Access check: {adminCheckError}</p>}
        </section>
      </main>
    )
  }

  return (
    <>
      <AdminNavbar />
      <div className='flex'>
        <AdminSidebar />
        <div className='flex-1 px-4 py-10 md:px-10 h-[calc(100vh-64px)] overflow-y-auto'>
          <Outlet />
        </div>
      </div>
    </>
  )
}

export default Layout
