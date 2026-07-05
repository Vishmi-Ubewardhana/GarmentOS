import { useState, useEffect } from 'react'
import axios from 'axios'

const API_BASE_URL = 'http://localhost:8000/workers'
const AUTH_URL = 'http://localhost:8000/auth/login'

// Type definitions
interface Worker {
  worker_id: number
  employee_no: string
  first_name: string
  last_name: string
  gender: string
  date_of_birth: string
  phone: string
  email: string | null
  address: string
  department: string
  designation: string
  salary: number
  join_date: string
  status: string
}

interface WorkerFormState {
  employee_no: string
  first_name: string
  last_name: string
  gender: string
  date_of_birth: string
  phone: string
  email: string
  address: string
  department: string
  designation: string
  salary: string
  join_date: string
  status: string
}

const initialFormState: WorkerFormState = {
  employee_no: '',
  first_name: '',
  last_name: '',
  gender: 'Male',
  date_of_birth: '',
  phone: '',
  email: '',
  address: '',
  department: 'Sewing',
  designation: 'Operator',
  salary: '',
  join_date: new Date().toISOString().split('T')[0],
  status: 'Active'
}

function App() {
  // Authentication State
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'))
  const [userRole, setUserRole] = useState<string | null>(localStorage.getItem('role'))
  const [userEmail, setUserEmail] = useState<string | null>(localStorage.getItem('email'))
  
  // Login Form State
  const [loginEmail, setLoginEmail] = useState('')
  const [loginPassword, setLoginPassword] = useState('')
  const [loginError, setLoginError] = useState<string | null>(null)
  const [loginLoading, setLoginLoading] = useState(false)

  // Worker registry state
  const [workers, setWorkers] = useState<Worker[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // Search & Filter
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedDept, setSelectedDept] = useState('')
  
  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  
  // Active states
  const [formData, setFormData] = useState<WorkerFormState>(initialFormState)
  const [selectedWorkerId, setSelectedWorkerId] = useState<number | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Setup Axios Auth Header
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
    } else {
      delete axios.defaults.headers.common['Authorization']
    }
  }, [token])

  // Fetch Workers
  const fetchWorkers = async () => {
    if (!token) return
    setLoading(true)
    setError(null)
    try {
      const response = await axios.get<Worker[]>(API_BASE_URL, {
        params: {
          search: searchTerm || undefined,
          department: selectedDept || undefined
        }
      })
      setWorkers(response.data)
    } catch (err: any) {
      console.error(err)
      if (err.response?.status === 401) {
        handleLogout()
      } else if (err.response?.status === 403) {
        setError('Forbidden: You do not have permission to view worker records.')
      } else {
        setError('Could not fetch data. Please verify your connection to the server.')
      }
    } finally {
      setLoading(false)
    }
  }

  // Reload when search/filter/token changes
  useEffect(() => {
    if (token && userRole !== 'store_keeper') {
      const delayDebounce = setTimeout(() => {
        fetchWorkers()
      }, 300)
      return () => clearTimeout(delayDebounce)
    }
  }, [searchTerm, selectedDept, token, userRole])

  // Handle Login Submit
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoginLoading(true)
    setLoginError(null)
    try {
      const response = await axios.post<{ access_token: string; role: string; email: string }>(AUTH_URL, {
        email: loginEmail,
        password: loginPassword
      })
      
      const { access_token, role, email } = response.data
      localStorage.setItem('token', access_token)
      localStorage.setItem('role', role)
      localStorage.setItem('email', email)
      
      setToken(access_token)
      setUserRole(role)
      setUserEmail(email)
    } catch (err: any) {
      console.error(err)
      setLoginError(err.response?.data?.detail || 'Invalid email or password.')
    } finally {
      setLoginLoading(false)
    }
  }

  // Quick Demo Login Function
  const handleDemoLogin = async (email: string) => {
    setLoginLoading(true)
    setLoginError(null)
    try {
      const response = await axios.post<{ access_token: string; role: string; email: string }>(AUTH_URL, {
        email,
        password: 'Admin@123'
      })
      
      const { access_token, role, email: resEmail } = response.data
      localStorage.setItem('token', access_token)
      localStorage.setItem('role', role)
      localStorage.setItem('email', resEmail)
      
      setToken(access_token)
      setUserRole(role)
      setUserEmail(resEmail)
    } catch (err: any) {
      console.error(err)
      setLoginError('Failed to perform demo login.')
    } finally {
      setLoginLoading(false)
    }
  }

  // Handle Logout
  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('role')
    localStorage.removeItem('email')
    setToken(null)
    setUserRole(null)
    setUserEmail(null)
    setWorkers([])
  }

  // Form Field Change
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  // Open Modals
  const openAddModal = () => {
    setFormData(initialFormState)
    setSubmitError(null)
    setIsAddModalOpen(true)
  }

  const openEditModal = (worker: Worker) => {
    setSelectedWorkerId(worker.worker_id)
    setFormData({
      employee_no: worker.employee_no,
      first_name: worker.first_name,
      last_name: worker.last_name,
      gender: worker.gender,
      date_of_birth: worker.date_of_birth,
      phone: worker.phone,
      email: worker.email || '',
      address: worker.address,
      department: worker.department,
      designation: worker.designation,
      salary: String(worker.salary),
      join_date: worker.join_date,
      status: worker.status
    })
    setSubmitError(null)
    setIsEditModalOpen(true)
  }

  const openDeleteModal = (workerId: number) => {
    setSelectedWorkerId(workerId)
    setIsDeleteModalOpen(true)
  }

  // Submit operations
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setSubmitError(null)
    try {
      await axios.post(API_BASE_URL, {
        ...formData,
        email: formData.email || null,
        salary: parseFloat(formData.salary)
      })
      setIsAddModalOpen(false)
      fetchWorkers()
    } catch (err: any) {
      console.error(err)
      setSubmitError(err.response?.data?.detail || 'An error occurred while creating the worker.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedWorkerId === null) return
    setSubmitting(true)
    setSubmitError(null)
    try {
      await axios.put(`${API_BASE_URL}/${selectedWorkerId}`, {
        ...formData,
        email: formData.email || null,
        salary: parseFloat(formData.salary)
      })
      setIsEditModalOpen(false)
      fetchWorkers()
    } catch (err: any) {
      console.error(err)
      setSubmitError(err.response?.data?.detail || 'An error occurred while updating the worker.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteSubmit = async () => {
    if (selectedWorkerId === null) return
    setSubmitting(true)
    try {
      await axios.delete(`${API_BASE_URL}/${selectedWorkerId}`)
      setIsDeleteModalOpen(false)
      fetchWorkers()
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.detail || 'An error occurred while deleting the worker.')
    } finally {
      setSubmitting(false)
    }
  }

  // Role Access Rules
  const canEdit = userRole === 'manager' || userRole === 'hr_officer'
  const isBlocked = userRole === 'store_keeper'

  // Computed metrics
  const activeCount = workers.filter(w => w.status === 'Active').length
  const totalSalary = workers.reduce((acc, w) => acc + w.salary, 0)
  const averageSalary = workers.length ? (totalSalary / workers.length).toFixed(2) : '0.00'

  // 1. RENDER LOGIN SCREEN (IF UNAUTHENTICATED)
  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 py-12 text-zinc-100 font-sans">
        <div className="w-full max-w-md space-y-8 bg-zinc-900 border border-zinc-800 p-8 rounded-2xl shadow-2xl relative overflow-hidden">
          {/* Decorative background gradients */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-violet-600/10 rounded-full blur-2xl pointer-events-none"></div>
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-indigo-600/10 rounded-full blur-2xl pointer-events-none"></div>

          <div className="text-center space-y-2 relative">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center font-bold text-white text-xl mx-auto shadow-lg shadow-violet-500/25">
              G
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white">Sign in to GarmentOS</h2>
            <p className="text-sm text-zinc-400">Enter your credentials to manage the factory</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4 relative">
            {loginError && (
              <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-lg font-medium text-center">
                {loginError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Email Address</label>
              <input
                type="email"
                required
                placeholder="e.g. manager@garmentos.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500 placeholder-zinc-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Password</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500 placeholder-zinc-600"
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-bold text-sm text-white rounded-xl shadow-lg cursor-pointer transition-all active:scale-[0.98]"
            >
              {loginLoading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          {/* Quick Login Section */}
          <div className="pt-6 border-t border-zinc-850 space-y-3 relative">
            <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider block text-center">Quick Demo Accounts</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleDemoLogin('manager@garmentos.com')}
                className="px-3 py-2 text-xs bg-zinc-950 hover:bg-zinc-800 border border-zinc-850 hover:border-zinc-700 text-zinc-300 rounded-xl transition-all cursor-pointer text-left flex flex-col"
              >
                <span className="font-semibold text-white">Manager</span>
                <span className="text-[10px] text-zinc-500">Full Access</span>
              </button>
              
              <button
                onClick={() => handleDemoLogin('hr@garmentos.com')}
                className="px-3 py-2 text-xs bg-zinc-950 hover:bg-zinc-800 border border-zinc-850 hover:border-zinc-700 text-zinc-300 rounded-xl transition-all cursor-pointer text-left flex flex-col"
              >
                <span className="font-semibold text-white">HR Officer</span>
                <span className="text-[10px] text-zinc-500">Full Access</span>
              </button>

              <button
                onClick={() => handleDemoLogin('supervisor@garmentos.com')}
                className="px-3 py-2 text-xs bg-zinc-950 hover:bg-zinc-800 border border-zinc-850 hover:border-zinc-700 text-zinc-300 rounded-xl transition-all cursor-pointer text-left flex flex-col"
              >
                <span className="font-semibold text-white">Supervisor</span>
                <span className="text-[10px] text-zinc-500">Read Only</span>
              </button>

              <button
                onClick={() => handleDemoLogin('storekeeper@garmentos.com')}
                className="px-3 py-2 text-xs bg-zinc-950 hover:bg-zinc-800 border border-zinc-850 hover:border-zinc-700 text-zinc-300 rounded-xl transition-all cursor-pointer text-left flex flex-col"
              >
                <span className="font-semibold text-white">Store Keeper</span>
                <span className="text-[10px] text-zinc-500">Access Blocked</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // 2. RENDER MAIN DASHBOARD VIEW
  return (
    <div className="flex min-h-screen bg-zinc-950 text-zinc-100 font-sans antialiased">
      {/* Sidebar */}
      <aside className="w-64 bg-zinc-900 border-r border-zinc-800 flex flex-col justify-between shrink-0">
        <div>
          {/* Logo / Header */}
          <div className="h-16 flex items-center gap-3 px-6 border-b border-zinc-800 bg-zinc-900/50">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-violet-600 to-fuchsia-600 flex items-center justify-center font-bold text-white shadow-lg shadow-violet-500/20">
              G
            </div>
            <span className="font-bold text-lg tracking-wider bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
              GarmentOS
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            <a href="#" className="flex items-center gap-3 px-4 py-3 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50 transition-all duration-200">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2v-4zM14 16a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2v-4z" /></svg>
              Dashboard
            </a>
            
            <a href="#" className={`flex items-center gap-3 px-4 py-3 rounded-lg border font-medium ${
              isBlocked
                ? 'text-zinc-600 border-transparent cursor-not-allowed'
                : 'bg-gradient-to-r from-violet-600/20 to-indigo-600/10 border-violet-500/20 text-violet-400'
            }`}>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
              Workers Registry {isBlocked && <span className="text-[9px] bg-rose-500/10 border border-rose-500/20 px-1 rounded text-rose-400 ml-auto">lock</span>}
            </a>

            <a href="#" className="flex items-center gap-3 px-4 py-3 rounded-lg text-zinc-650 cursor-not-allowed">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
              Attendance <span className="text-[10px] bg-zinc-800 px-1.5 py-0.5 rounded text-zinc-600 ml-auto">lock</span>
            </a>

            <a href="#" className="flex items-center gap-3 px-4 py-3 rounded-lg text-zinc-650 cursor-not-allowed">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
              Payroll <span className="text-[10px] bg-zinc-800 px-1.5 py-0.5 rounded text-zinc-600 ml-auto">lock</span>
            </a>
          </nav>
        </div>

        {/* User Card with logout */}
        <div className="p-4 border-t border-zinc-800 bg-zinc-900/20 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-violet-600/10 border border-violet-500/10 flex items-center justify-center font-bold text-violet-400 capitalize">
              {userRole?.charAt(0) || 'A'}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-semibold text-zinc-200 truncate capitalize">{userRole?.replace('_', ' ')}</span>
              <span className="text-[10px] text-zinc-500 truncate">{userEmail}</span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full shrink-0 flex items-center justify-center gap-2 py-2 border border-zinc-850 hover:bg-rose-500/10 text-zinc-400 hover:text-rose-400 hover:border-rose-500/20 font-semibold text-xs rounded-xl cursor-pointer transition-all active:scale-[0.98]"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top Header */}
        <header className="h-16 border-b border-zinc-850 bg-zinc-900/30 flex items-center justify-between px-8 sticky top-0 backdrop-blur-md z-10">
          <h1 className="text-xl font-bold tracking-tight text-white m-0 py-0">Workers Registry</h1>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/15">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
              Live Sync Active
            </span>
          </div>
        </header>

        {/* Content Body */}
        {isBlocked ? (
          // BLOCKED SCREEN FOR STORE KEEPER
          <div className="flex-1 p-8 flex flex-col items-center justify-center max-w-3xl mx-auto text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/10 flex items-center justify-center">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m0-8V7m0 10V5m9 3H3m12 0v10m-6 0V8" /></svg>
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-white m-0">Access Restricted</h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Your account role (<strong>store_keeper</strong>) does not have permissions to access the Workers Registry module. 
                This module is restricted to HR Officers, Managers, and Supervisors. Please contact your administrator if you believe this is in error.
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="px-5 py-2.5 rounded-xl border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-sm font-semibold text-zinc-300 transition-colors cursor-pointer"
            >
              Sign in with another account
            </button>
          </div>
        ) : (
          // WORKER REGISTRY VIEW FOR AUTHORIZED USERS
          <div className="flex-1 p-8 space-y-6 max-w-7xl w-full mx-auto">
            {/* Error Alert */}
            {error && (
              <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-start gap-3 text-rose-400 text-sm">
                <svg className="w-5 h-5 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <div>
                  <span className="font-semibold block">Error Fetching Data</span>
                  <span>{error}</span>
                  <button onClick={fetchWorkers} className="underline block mt-2 text-rose-300 hover:text-white transition-colors">
                    Try Reconnecting
                  </button>
                </div>
              </div>
            )}

            {/* Quick Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Headcount */}
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Total Headcount</span>
                  <span className="text-3xl font-bold text-white tracking-tight">{workers.length}</span>
                </div>
                <div className="p-3 rounded-xl bg-violet-500/10 text-violet-400 border border-violet-500/10">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                </div>
              </div>

              {/* Active */}
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Active Status</span>
                  <span className="text-3xl font-bold text-white tracking-tight">{activeCount}</span>
                </div>
                <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/10">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
              </div>

              {/* Salary */}
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Average Basic Salary</span>
                  <span className="text-3xl font-bold text-white tracking-tight">${averageSalary}</span>
                </div>
                <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/10">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
              </div>
            </div>

            {/* Actions toolbar */}
            <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-2xl flex flex-col md:flex-row gap-4 items-center justify-between">
              {/* Search input and department filtering */}
              <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto flex-1">
                <div className="relative flex-1 max-w-md">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-zinc-500 pointer-events-none">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  </span>
                  <input
                    type="text"
                    placeholder="Search by name, employee code, role..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-violet-500 transition-colors"
                  />
                </div>
                
                <select
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  className="py-2 pl-3 pr-8 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-300 focus:outline-none focus:border-violet-500 transition-colors"
                >
                  <option value="">All Departments</option>
                  <option value="Sewing">Sewing</option>
                  <option value="Cutting">Cutting</option>
                  <option value="QA">QA</option>
                  <option value="Finishing">Finishing</option>
                  <option value="Packing">Packing</option>
                  <option value="Administration">Administration</option>
                </select>
              </div>

              {/* Add New Worker Button (Hidden for Read-Only roles like supervisor) */}
              {canEdit && (
                <button
                  onClick={openAddModal}
                  className="w-full md:w-auto shrink-0 flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-sm text-white shadow-lg cursor-pointer transition-all active:scale-[0.98]"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                  Add New Employee
                </button>
              )}
            </div>

            {/* Workers Table */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-zinc-850/50 border-b border-zinc-800/80 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                      <th className="px-6 py-4">Employee Code</th>
                      <th className="px-6 py-4">Full Name</th>
                      <th className="px-6 py-4">Dept / Designation</th>
                      <th className="px-6 py-4">Salary</th>
                      <th className="px-6 py-4">Join Date</th>
                      <th className="px-6 py-4">Status</th>
                      {canEdit && <th className="px-6 py-4 text-right">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-850/40 text-sm text-zinc-300">
                    {loading ? (
                      Array.from({ length: 3 }).map((_, i) => (
                        <tr key={i} className="animate-pulse">
                          <td className="px-6 py-4"><div className="h-4 bg-zinc-800 rounded w-16"></div></td>
                          <td className="px-6 py-4"><div className="h-4 bg-zinc-800 rounded w-36"></div></td>
                          <td className="px-6 py-4"><div className="h-4 bg-zinc-800 rounded w-28"></div></td>
                          <td className="px-6 py-4"><div className="h-4 bg-zinc-800 rounded w-16"></div></td>
                          <td className="px-6 py-4"><div className="h-4 bg-zinc-800 rounded w-24"></div></td>
                          <td className="px-6 py-4"><div className="h-5 bg-zinc-800 rounded-full w-12"></div></td>
                          {canEdit && <td className="px-6 py-4 text-right"><div className="h-8 bg-zinc-800 rounded ml-auto w-24"></div></td>}
                        </tr>
                      ))
                    ) : workers.length === 0 ? (
                      <tr>
                        <td colSpan={canEdit ? 7 : 6} className="px-6 py-12 text-center text-zinc-500">
                          <svg className="w-12 h-12 mx-auto text-zinc-650 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                          No workers found.
                        </td>
                      </tr>
                    ) : (
                      workers.map((worker) => (
                        <tr key={worker.worker_id} className="hover:bg-zinc-800/20 transition-colors group">
                          <td className="px-6 py-4 font-mono text-zinc-400 font-medium">
                            {worker.employee_no}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="font-semibold text-white group-hover:text-violet-400 transition-colors">
                                {worker.first_name} {worker.last_name}
                              </span>
                              <span className="text-[11px] text-zinc-500">{worker.gender} • {worker.phone}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className="font-medium text-zinc-200">{worker.department}</span>
                              <span className="text-[11px] text-zinc-500">{worker.designation}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 font-medium text-zinc-200">
                            ${worker.salary.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </td>
                          <td className="px-6 py-4 text-zinc-400 text-xs">
                            {new Date(worker.join_date).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            })}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                              worker.status === 'Active'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/15'
                                : 'bg-zinc-800 text-zinc-400 border border-zinc-700/50'
                            }`}>
                              {worker.status}
                            </span>
                          </td>
                          {canEdit && (
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => openEditModal(worker)}
                                  className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-750 text-zinc-400 hover:text-zinc-200 cursor-pointer transition-colors"
                                  title="Edit"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                                </button>
                                <button
                                  onClick={() => openDeleteModal(worker.worker_id)}
                                  className="p-1.5 rounded-lg bg-zinc-800 hover:bg-rose-500/10 text-zinc-400 hover:text-rose-400 border border-transparent hover:border-rose-500/20 cursor-pointer transition-colors"
                                  title="Delete"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Add Worker Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <h2 className="text-lg font-bold text-white m-0">Add New Worker</h2>
              <button onClick={() => setIsAddModalOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleAddSubmit}>
              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                {submitError && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-lg font-medium">
                    {submitError}
                  </div>
                )}
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Employee Code *</label>
                    <input
                      type="text"
                      name="employee_no"
                      required
                      placeholder="e.g. EMP1001"
                      value={formData.employee_no}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Gender *</label>
                    <select
                      name="gender"
                      value={formData.gender}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">First Name *</label>
                    <input
                      type="text"
                      name="first_name"
                      required
                      placeholder="e.g. John"
                      value={formData.first_name}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Last Name *</label>
                    <input
                      type="text"
                      name="last_name"
                      required
                      placeholder="e.g. Doe"
                      value={formData.last_name}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Birth Date *</label>
                    <input
                      type="date"
                      name="date_of_birth"
                      required
                      value={formData.date_of_birth}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Phone Number *</label>
                    <input
                      type="text"
                      name="phone"
                      required
                      placeholder="e.g. +94771234567"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Email (Optional)</label>
                    <input
                      type="email"
                      name="email"
                      placeholder="e.g. john.doe@mail.com"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Salary (USD/mo) *</label>
                    <input
                      type="number"
                      step="0.01"
                      name="salary"
                      required
                      placeholder="e.g. 350.00"
                      value={formData.salary}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Department *</label>
                    <select
                      name="department"
                      value={formData.department}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    >
                      <option value="Sewing">Sewing</option>
                      <option value="Cutting">Cutting</option>
                      <option value="QA">QA</option>
                      <option value="Finishing">Finishing</option>
                      <option value="Packing">Packing</option>
                      <option value="Administration">Administration</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Designation *</label>
                    <select
                      name="designation"
                      value={formData.designation}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    >
                      <option value="Operator">Operator</option>
                      <option value="Supervisor">Supervisor</option>
                      <option value="Manager">Manager</option>
                      <option value="Helper">Helper</option>
                      <option value="Technician">Technician</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Join Date *</label>
                    <input
                      type="date"
                      name="join_date"
                      required
                      value={formData.join_date}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Status *</label>
                    <select
                      name="status"
                      value={formData.status}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Home Address *</label>
                  <textarea
                    name="address"
                    required
                    placeholder="Enter full residential address"
                    rows={2}
                    value={formData.address}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 placeholder-zinc-650 focus:outline-none focus:border-violet-500"
                  />
                </div>
              </div>

              <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-sm text-white rounded-xl shadow-lg cursor-pointer transition-all active:scale-[0.98]"
                >
                  {submitting ? 'Adding...' : 'Add Worker'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Worker Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <h2 className="text-lg font-bold text-white m-0">Edit Worker Profile</h2>
              <button onClick={() => setIsEditModalOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleEditSubmit}>
              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                {submitError && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-lg font-medium">
                    {submitError}
                  </div>
                )}
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Employee Code *</label>
                    <input
                      type="text"
                      name="employee_no"
                      required
                      value={formData.employee_no}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Gender *</label>
                    <select
                      name="gender"
                      value={formData.gender}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">First Name *</label>
                    <input
                      type="text"
                      name="first_name"
                      required
                      value={formData.first_name}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Last Name *</label>
                    <input
                      type="text"
                      name="last_name"
                      required
                      value={formData.last_name}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Birth Date *</label>
                    <input
                      type="date"
                      name="date_of_birth"
                      required
                      value={formData.date_of_birth}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Phone Number *</label>
                    <input
                      type="text"
                      name="phone"
                      required
                      value={formData.phone}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Email (Optional)</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Salary (USD/mo) *</label>
                    <input
                      type="number"
                      step="0.01"
                      name="salary"
                      required
                      value={formData.salary}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Department *</label>
                    <select
                      name="department"
                      value={formData.department}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    >
                      <option value="Sewing">Sewing</option>
                      <option value="Cutting">Cutting</option>
                      <option value="QA">QA</option>
                      <option value="Finishing">Finishing</option>
                      <option value="Packing">Packing</option>
                      <option value="Administration">Administration</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Designation *</label>
                    <select
                      name="designation"
                      value={formData.designation}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    >
                      <option value="Operator">Operator</option>
                      <option value="Supervisor">Supervisor</option>
                      <option value="Manager">Manager</option>
                      <option value="Helper">Helper</option>
                      <option value="Technician">Technician</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Join Date *</label>
                    <input
                      type="date"
                      name="join_date"
                      required
                      value={formData.join_date}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Status *</label>
                    <select
                      name="status"
                      value={formData.status}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Home Address *</label>
                  <textarea
                    name="address"
                    required
                    rows={2}
                    value={formData.address}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                  />
                </div>
              </div>

              <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-sm text-white rounded-xl shadow-lg cursor-pointer transition-all active:scale-[0.98]"
                >
                  {submitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="p-6 space-y-4">
              <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/10 flex items-center justify-center mx-auto">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              </div>
              <div className="text-center space-y-2">
                <h2 className="text-lg font-bold text-white m-0">Confirm Deletion</h2>
                <p className="text-sm text-zinc-400">
                  Are you sure you want to delete this employee? This action is permanent and cannot be undone.
                </p>
              </div>
            </div>
            
            <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteSubmit}
                disabled={submitting}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-500 active:bg-rose-700 font-semibold text-sm text-white rounded-xl shadow-lg cursor-pointer transition-colors"
              >
                {submitting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
