import { useState, useEffect } from 'react'
import axios from 'axios'

const API_BASE_URL = 'http://127.0.0.1:8000/workers'
const AUTH_URL = 'http://127.0.0.1:8000/auth/login'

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
  department_id: string
  department: string
  designation_id: string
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
  department_id: '',
  department: 'Sewing',
  designation_id: '',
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

  // Active Navigation Tab
  const [activeTab, setActiveTab] = useState<'dashboard' | 'workers' | 'attendance' | 'departments' | 'designations' | 'leaves' | 'inventory'>('workers')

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

  // Attendance state
  const [attendanceList, setAttendanceList] = useState<any[]>([])
  const [attendanceLoading, setAttendanceLoading] = useState(false)
  const [attendanceError, setAttendanceError] = useState<string | null>(null)
  
  // Attendance filters
  const [attendanceSearch, setAttendanceSearch] = useState('')
  const [attendanceDateFilter, setAttendanceDateFilter] = useState(new Date().toISOString().split('T')[0])
  const [attendanceStatusFilter, setAttendanceStatusFilter] = useState('')

  // Attendance Modals
  const [isAddAttendanceOpen, setIsAddAttendanceOpen] = useState(false)
  const [isEditAttendanceOpen, setIsEditAttendanceOpen] = useState(false)
  const [isDeleteAttendanceOpen, setIsDeleteAttendanceOpen] = useState(false)

  // Attendance active form states
  const [attendanceForm, setAttendanceForm] = useState({
    worker_id: '',
    date: new Date().toISOString().split('T')[0],
    check_in: '08:00',
    check_out: '17:00',
    status: 'present',
    overtime_hours: '0.00',
    note: ''
  })
  const [selectedAttendanceId, setSelectedAttendanceId] = useState<string | null>(null)
  const [attendanceSubmitting, setAttendanceSubmitting] = useState(false)
  const [attendanceSubmitError, setAttendanceSubmitError] = useState<string | null>(null)

  // Department state
  const [departmentsList, setDepartmentsList] = useState<any[]>([])
  const [departmentsLoading, setDepartmentsLoading] = useState(false)
  const [departmentsError, setDepartmentsError] = useState<string | null>(null)

  // Department filters
  const [departmentSearch, setDepartmentSearch] = useState('')
  const [departmentActiveFilter, setDepartmentActiveFilter] = useState('')

  // Department Modals
  const [isAddDepartmentOpen, setIsAddDepartmentOpen] = useState(false)
  const [isEditDepartmentOpen, setIsEditDepartmentOpen] = useState(false)
  const [isDeleteDepartmentOpen, setIsDeleteDepartmentOpen] = useState(false)

  // Department active form states
  const [departmentForm, setDepartmentForm] = useState({
    department_name: '',
    department_code: '',
    description: '',
    manager_name: '',
    location: '',
    is_active: true
  })
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<number | null>(null)
  const [departmentSubmitting, setDepartmentSubmitting] = useState(false)
  const [departmentSubmitError, setDepartmentSubmitError] = useState<string | null>(null)

  // Designation state
  const [designationsList, setDesignationsList] = useState<any[]>([])
  const [designationsLoading, setDesignationsLoading] = useState(false)
  const [designationsError, setDesignationsError] = useState<string | null>(null)

  // Designation filters
  const [designationSearch, setDesignationSearch] = useState('')
  const [designationDeptFilter, setDesignationDeptFilter] = useState('')

  // Designation Modals
  const [isAddDesignationOpen, setIsAddDesignationOpen] = useState(false)
  const [isEditDesignationOpen, setIsEditDesignationOpen] = useState(false)
  const [isDeleteDesignationOpen, setIsDeleteDesignationOpen] = useState(false)

  // Designation active form states
  const [designationForm, setDesignationForm] = useState({
    designation_name: '',
    designation_code: '',
    department_id: '',
    basic_salary: '',
    overtime_rate: '',
    description: '',
    is_active: true
  })
  const [selectedDesignationId, setSelectedDesignationId] = useState<number | null>(null)
  const [designationSubmitting, setDesignationSubmitting] = useState(false)
  const [designationSubmitError, setDesignationSubmitError] = useState<string | null>(null)

  // Leave state
  const [leavesList, setLeavesList] = useState<any[]>([])
  const [leavesLoading, setLeavesLoading] = useState(false)
  const [leavesError, setLeavesError] = useState<string | null>(null)

  // Leave filters
  const [leaveSearch, setLeaveSearch] = useState('')
  const [leaveStatusFilter, setLeaveStatusFilter] = useState('')
  const [leaveTypeFilter, setLeaveTypeFilter] = useState('')

  // Leave Modals
  const [isApplyLeaveOpen, setIsApplyLeaveOpen] = useState(false)
  const [isCancelLeaveOpen, setIsCancelLeaveOpen] = useState(false)
  
  // Leave active form states
  const [leaveForm, setLeaveForm] = useState({
    worker_id: '',
    leave_type: 'Annual Leave',
    start_date: new Date().toISOString().split('T')[0],
    end_date: new Date().toISOString().split('T')[0],
    reason: '',
    attachment: ''
  })
  const [selectedLeaveId, setSelectedLeaveId] = useState<number | null>(null)
  const [leaveSubmitting, setLeaveSubmitting] = useState(false)
  const [leaveSubmitError, setLeaveSubmitError] = useState<string | null>(null)

  // Manager dashboard leave stats
  const [todayOnLeaveCount, setTodayOnLeaveCount] = useState(0)
  const [pendingLeaveCount, setPendingLeaveCount] = useState(0)
  const [approvedThisMonth, setApprovedThisMonth] = useState(0)
  const [rejectedThisMonth, setRejectedThisMonth] = useState(0)
  const [leaveStatsDept, setLeaveStatsDept] = useState<any[]>([])

  // Inventory state
  const [inventoryList, setInventoryList] = useState<any[]>([])
  const [inventoryLoading, setInventoryLoading] = useState(false)
  const [inventoryError, setInventoryError] = useState<string | null>(null)

  // Inventory filters
  const [inventorySearch, setInventorySearch] = useState('')
  const [inventoryCategoryFilter, setInventoryCategoryFilter] = useState('')
  const [inventoryWarehouseFilter, setInventoryWarehouseFilter] = useState('')
  const [inventoryLowStockFilter, setInventoryLowStockFilter] = useState(false)

  // Inventory Dashboard
  const [inventoryDashboard, setInventoryDashboard] = useState({
    total_items: 0,
    low_stock_items: 0,
    out_of_stock_items: 0,
    total_value: 0,
    today_stock_in: 0,
    today_stock_out: 0
  })

  // Modals
  const [isAddItemOpen, setIsAddItemOpen] = useState(false)
  const [isEditItemOpen, setIsEditItemOpen] = useState(false)
  const [isStockTransactionOpen, setIsStockTransactionOpen] = useState(false)
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)

  // Active form states
  const [inventoryForm, setInventoryForm] = useState({
    item_code: '',
    item_name: '',
    category_id: 'Fabric',
    unit: 'meters',
    minimum_stock: '0',
    cost_price: '',
    warehouse_id: '',
    supplier_id: '',
    current_stock: '0'
  })

  const [transactionForm, setTransactionForm] = useState({
    transaction_type: 'IN',
    quantity: '',
    reference_type: 'Purchase',
    reference_id: '',
    remarks: ''
  })

  const [historyList, setHistoryList] = useState<any[]>([])
  const [selectedItemId, setSelectedItemId] = useState<number | null>(null)
  const [selectedItemCode, setSelectedItemCode] = useState('')
  const [selectedItemName, setSelectedItemName] = useState('')
  const [inventorySubmitting, setInventorySubmitting] = useState(false)
  const [inventorySubmitError, setInventorySubmitError] = useState<string | null>(null)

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

  // Fetch Attendance Records
  const fetchAttendance = async () => {
    if (!token) return
    setAttendanceLoading(true)
    setAttendanceError(null)
    try {
      const params: any = {}
      if (attendanceSearch) params.search = attendanceSearch
      if (attendanceDateFilter) params.date = attendanceDateFilter
      if (attendanceStatusFilter) params.status = attendanceStatusFilter
      
      const response = await axios.get<any[]>('http://127.0.0.1:8000/attendance/', { params })
      setAttendanceList(response.data)
    } catch (err: any) {
      console.error(err)
      if (err.response?.status === 401) {
        handleLogout()
      } else {
        setAttendanceError(err.response?.data?.detail || 'Could not fetch attendance records.')
      }
    } finally {
      setAttendanceLoading(false)
    }
  }

  // Trigger attendance fetch when filters or token change
  useEffect(() => {
    if (token && activeTab === 'attendance') {
      const delayDebounce = setTimeout(() => {
        fetchAttendance()
      }, 300)
      return () => clearTimeout(delayDebounce)
    }
  }, [attendanceSearch, attendanceDateFilter, attendanceStatusFilter, token, activeTab])

  // If workers are loaded for registry, also ensure they are loaded when starting log modal
  useEffect(() => {
    if (token && activeTab === 'attendance' && userRole !== 'store_keeper' && workers.length === 0) {
      fetchWorkers()
    }
  }, [activeTab, token])

  // Handle Attendance Form submission
  const handleAttendanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setAttendanceSubmitting(true)
    setAttendanceSubmitError(null)
    try {
      const payload = {
        worker_id: parseInt(attendanceForm.worker_id),
        date: attendanceForm.date,
        check_in: attendanceForm.check_in || null,
        check_out: attendanceForm.check_out || null,
        status: attendanceForm.status,
        overtime_hours: parseFloat(attendanceForm.overtime_hours || '0.00'),
        note: attendanceForm.note || null
      }

      if (isEditAttendanceOpen && selectedAttendanceId) {
        await axios.put(`http://127.0.0.1:8000/attendance/${selectedAttendanceId}`, payload)
      } else {
        await axios.post('http://127.0.0.1:8000/attendance/', payload)
      }

      setIsAddAttendanceOpen(false)
      setIsEditAttendanceOpen(false)
      fetchAttendance()
    } catch (err: any) {
      console.error(err)
      setAttendanceSubmitError(err.response?.data?.detail || 'Error saving attendance record. Please try again.')
    } finally {
      setAttendanceSubmitting(false)
    }
  }

  // Handle Attendance Delete submission
  const handleAttendanceDelete = async () => {
    if (!selectedAttendanceId) return
    setAttendanceSubmitting(true)
    setAttendanceSubmitError(null)
    try {
      await axios.delete(`http://127.0.0.1:8000/attendance/${selectedAttendanceId}`)
      setIsDeleteAttendanceOpen(false)
      fetchAttendance()
    } catch (err: any) {
      console.error(err)
      setAttendanceSubmitError(err.response?.data?.detail || 'Error deleting attendance record.')
    } finally {
      setAttendanceSubmitting(false)
    }
  }

  // Fetch Departments
  const fetchDepartments = async () => {
    if (!token) return
    setDepartmentsLoading(true)
    setDepartmentsError(null)
    try {
      const params: any = {}
      if (departmentSearch) params.search = departmentSearch
      
      const response = await axios.get<any[]>('http://127.0.0.1:8000/departments/', { params })
      setDepartmentsList(response.data)
    } catch (err: any) {
      console.error(err)
      if (err.response?.status === 401) {
        handleLogout()
      } else {
        setDepartmentsError(err.response?.data?.detail || 'Could not fetch departments.')
      }
    } finally {
      setDepartmentsLoading(false)
    }
  }

  // Fetch departments when search or tab changes
  useEffect(() => {
    if (token && (activeTab === 'departments' || activeTab === 'workers')) {
      const delayDebounce = setTimeout(() => {
        fetchDepartments()
      }, 300)
      return () => clearTimeout(delayDebounce)
    }
  }, [departmentSearch, token, activeTab])

  // Handle Department Form submit
  const handleDepartmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setDepartmentSubmitting(true)
    setDepartmentSubmitError(null)
    try {
      const payload = {
        department_name: departmentForm.department_name,
        department_code: departmentForm.department_code,
        description: departmentForm.description || null,
        manager_name: departmentForm.manager_name || null,
        location: departmentForm.location || null,
        is_active: departmentForm.is_active
      }

      if (isEditDepartmentOpen && selectedDepartmentId !== null) {
        await axios.put(`http://127.0.0.1:8000/departments/${selectedDepartmentId}`, payload)
      } else {
        await axios.post('http://127.0.0.1:8000/departments/', payload)
      }

      setIsAddDepartmentOpen(false)
      setIsEditDepartmentOpen(false)
      fetchDepartments()
    } catch (err: any) {
      console.error(err)
      setDepartmentSubmitError(err.response?.data?.detail || 'Error saving department. Please check details.')
    } finally {
      setDepartmentSubmitting(false)
    }
  }

  // Handle Department Delete submit
  const handleDepartmentDelete = async () => {
    if (selectedDepartmentId === null) return
    setDepartmentSubmitting(true)
    setDepartmentSubmitError(null)
    try {
      await axios.delete(`http://127.0.0.1:8000/departments/${selectedDepartmentId}`)
      setIsDeleteDepartmentOpen(false)
      fetchDepartments()
    } catch (err: any) {
      console.error(err)
      setDepartmentSubmitError(err.response?.data?.detail || 'Error deleting department. Ensure no workers are assigned.')
    } finally {
      setDepartmentSubmitting(false)
    }
  }

  // Fetch Designations
  const fetchDesignations = async () => {
    if (!token) return
    setDesignationsLoading(true)
    setDesignationsError(null)
    try {
      const params: any = {}
      if (designationSearch) params.search = designationSearch
      if (designationDeptFilter) params.department_id = parseInt(designationDeptFilter)
      
      const response = await axios.get<any[]>('http://127.0.0.1:8000/designations/', { params })
      setDesignationsList(response.data)
    } catch (err: any) {
      console.error(err)
      if (err.response?.status === 401) {
        handleLogout()
      } else {
        setDesignationsError(err.response?.data?.detail || 'Could not fetch designations.')
      }
    } finally {
      setDesignationsLoading(false)
    }
  }

  // Fetch designations when filters or tab changes
  useEffect(() => {
    if (token && (activeTab === 'designations' || activeTab === 'workers')) {
      const delayDebounce = setTimeout(() => {
        fetchDesignations()
      }, 300)
      return () => clearTimeout(delayDebounce)
    }
  }, [designationSearch, designationDeptFilter, token, activeTab])

  // Handle Designation Form submit
  const handleDesignationSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setDesignationSubmitting(true)
    setDesignationSubmitError(null)
    try {
      const payload = {
        designation_name: designationForm.designation_name,
        designation_code: designationForm.designation_code,
        department_id: parseInt(designationForm.department_id),
        basic_salary: parseFloat(designationForm.basic_salary),
        overtime_rate: parseFloat(designationForm.overtime_rate),
        description: designationForm.description || null,
        is_active: designationForm.is_active
      }

      if (isEditDesignationOpen && selectedDesignationId !== null) {
        await axios.put(`http://127.0.0.1:8000/designations/${selectedDesignationId}`, payload)
      } else {
        await axios.post('http://127.0.0.1:8000/designations/', payload)
      }

      setIsAddDesignationOpen(false)
      setIsEditDesignationOpen(false)
      fetchDesignations()
    } catch (err: any) {
      console.error(err)
      setDesignationSubmitError(err.response?.data?.detail || 'Error saving designation. Please check details.')
    } finally {
      setDesignationSubmitting(false)
    }
  }

  // Handle Designation Delete submit
  const handleDesignationDelete = async () => {
    if (selectedDesignationId === null) return
    setDesignationSubmitting(true)
    setDesignationSubmitError(null)
    try {
      await axios.delete(`http://127.0.0.1:8000/designations/${selectedDesignationId}`)
      setIsDeleteDesignationOpen(false)
      fetchDesignations()
    } catch (err: any) {
      console.error(err)
      setDesignationSubmitError(err.response?.data?.detail || 'Error deleting designation. Ensure no workers are assigned.')
    } finally {
      setDesignationSubmitting(false)
    }
  }

  // Fetch Inventory Items
  const fetchInventoryItems = async () => {
    if (!token) return
    setInventoryLoading(true)
    setInventoryError(null)
    try {
      const params: any = {}
      if (inventorySearch) params.search = inventorySearch
      if (inventoryCategoryFilter) params.category_id = inventoryCategoryFilter
      if (inventoryWarehouseFilter) params.warehouse_id = inventoryWarehouseFilter
      if (inventoryLowStockFilter) params.low_stock = true
      
      const response = await axios.get<any[]>('http://127.0.0.1:8000/inventory/items', { params })
      setInventoryList(response.data)
    } catch (err: any) {
      console.error(err)
      setInventoryError(err.response?.data?.detail || 'Could not fetch inventory items.')
    } finally {
      setInventoryLoading(false)
    }
  }

  // Fetch Inventory Dashboard Stats
  const fetchInventoryDashboard = async () => {
    if (!token) return
    try {
      const response = await axios.get('http://127.0.0.1:8000/inventory/dashboard')
      setInventoryDashboard(response.data)
    } catch (err) {
      console.error('Error fetching inventory dashboard:', err)
    }
  }

  // Fetch Inventory Item Transactions History
  const fetchInventoryHistory = async (itemId: number) => {
    if (!token) return
    try {
      const response = await axios.get(`http://127.0.0.1:8000/inventory/items/${itemId}/transactions`)
      setHistoryList(response.data)
    } catch (err) {
      console.error('Error fetching item transaction history:', err)
    }
  }

  // Reload when tab or filters change
  useEffect(() => {
    if (token && (activeTab === 'inventory' || activeTab === 'dashboard')) {
      fetchInventoryItems()
      fetchInventoryDashboard()
    }
  }, [inventorySearch, inventoryCategoryFilter, inventoryWarehouseFilter, inventoryLowStockFilter, token, activeTab])

  // Handle Inventory Item Form Submit (Add/Edit)
  const handleInventorySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setInventorySubmitting(true)
    setInventorySubmitError(null)
    try {
      const payload: any = {
        item_code: inventoryForm.item_code,
        item_name: inventoryForm.item_name,
        category_id: inventoryForm.category_id,
        unit: inventoryForm.unit,
        minimum_stock: parseInt(inventoryForm.minimum_stock),
        cost_price: parseFloat(inventoryForm.cost_price),
        warehouse_id: inventoryForm.warehouse_id || null,
        supplier_id: inventoryForm.supplier_id || null
      }
      
      if (isAddItemOpen) {
        payload.current_stock = parseInt(inventoryForm.current_stock)
        await axios.post('http://127.0.0.1:8000/inventory/items', payload)
        setIsAddItemOpen(false)
      } else {
        await axios.put(`http://127.0.0.1:8000/inventory/items/${selectedItemId}`, payload)
        setIsEditItemOpen(false)
      }
      fetchInventoryItems()
      fetchInventoryDashboard()
    } catch (err: any) {
      console.error(err)
      setInventorySubmitError(err.response?.data?.detail || 'Error saving inventory item. Please check details.')
    } finally {
      setInventorySubmitting(false)
    }
  }

  // Handle Inventory Soft Delete
  const handleInventoryDelete = async (itemId: number) => {
    if (!window.confirm('Are you sure you want to delete this inventory item? (This is a soft delete)')) return
    try {
      await axios.delete(`http://127.0.0.1:8000/inventory/items/${itemId}`)
      fetchInventoryItems()
      fetchInventoryDashboard()
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.detail || 'Error deleting inventory item.')
    }
  }

  // Handle Inventory Transaction Form Submit (Stock In/Out/Adjustment)
  const handleTransactionSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedItemId === null) return
    setInventorySubmitting(true)
    setInventorySubmitError(null)
    try {
      const payload = {
        transaction_type: transactionForm.transaction_type,
        quantity: parseInt(transactionForm.quantity),
        reference_type: transactionForm.reference_type || null,
        reference_id: transactionForm.reference_id || null,
        remarks: transactionForm.remarks || null
      }
      
      await axios.post(`http://127.0.0.1:8000/inventory/items/${selectedItemId}/transactions`, payload)
      setIsStockTransactionOpen(false)
      fetchInventoryItems()
      fetchInventoryDashboard()
    } catch (err: any) {
      console.error(err)
      setInventorySubmitError(err.response?.data?.detail || 'Error logging stock transaction. Verify quantity/stock levels.')
    } finally {
      setInventorySubmitting(false)
    }
  }

  // Fetch Leaves
  const fetchLeaves = async () => {
    if (!token) return
    setLeavesLoading(true)
    setLeavesError(null)
    try {
      const url = userRole === 'worker' ? 'http://127.0.0.1:8000/leaves/my-leaves' : 'http://127.0.0.1:8000/leaves/report'
      const params: any = {}
      if (userRole !== 'worker' && leaveStatusFilter) params.status = leaveStatusFilter
      
      const response = await axios.get<any[]>(url, { params })
      setLeavesList(response.data)
      
      // Calculate dashboard metrics if HR or Manager
      if (userRole === 'manager' || userRole === 'hr_officer') {
        const now = new Date()
        const currentMonth = now.getMonth()
        const currentYear = now.getFullYear()
        
        const approvedCount = response.data.filter(l => {
          const d = new Date(l.applied_date)
          return l.status === 'approved' && d.getMonth() === currentMonth && d.getFullYear() === currentYear
        }).length
        
        const rejectedCount = response.data.filter(l => {
          const d = new Date(l.applied_date)
          return l.status === 'rejected' && d.getMonth() === currentMonth && d.getFullYear() === currentYear
        }).length
        
        setApprovedThisMonth(approvedCount)
        setRejectedThisMonth(rejectedCount)
      }
    } catch (err: any) {
      console.error(err)
      setLeavesError(err.response?.data?.detail || 'Could not fetch leave requests.')
    } finally {
      setLeavesLoading(false)
    }
  }

  // Fetch Leave Stats (for manager dashboard)
  const fetchLeaveStats = async () => {
    if (!token) return
    try {
      const todayRes = await axios.get<any[]>('http://127.0.0.1:8000/leaves/today')
      setTodayOnLeaveCount(todayRes.data.length)
      
      const pendingRes = await axios.get<any[]>('http://127.0.0.1:8000/leaves/pending')
      setPendingLeaveCount(pendingRes.data.length)
      
      const statsRes = await axios.get<any[]>('http://127.0.0.1:8000/leaves/department-stats')
      setLeaveStatsDept(statsRes.data)
    } catch (err) {
      console.error('Error fetching leave stats:', err)
    }
  }

  // Fetch leaves when filters or tab changes
  useEffect(() => {
    if (token && (activeTab === 'leaves' || activeTab === 'dashboard')) {
      fetchLeaves()
      fetchLeaveStats()
    }
  }, [leaveStatusFilter, token, activeTab])

  // Handle Leave Apply Form submit
  const handleLeaveApply = async (e: React.FormEvent) => {
    e.preventDefault()
    setLeaveSubmitting(true)
    setLeaveSubmitError(null)
    try {
      const payload: any = {
        leave_type: leaveForm.leave_type,
        start_date: leaveForm.start_date,
        end_date: leaveForm.end_date,
        reason: leaveForm.reason || null,
        attachment: leaveForm.attachment || null
      }
      
      // If HR/Manager is applying, allow them to specify worker_id
      if (userRole !== 'worker' && leaveForm.worker_id) {
        payload.worker_id = parseInt(leaveForm.worker_id)
      }

      await axios.post('http://127.0.0.1:8000/leaves/apply', payload)
      setIsApplyLeaveOpen(false)
      fetchLeaves()
      fetchLeaveStats()
    } catch (err: any) {
      console.error(err)
      setLeaveSubmitError(err.response?.data?.detail || 'Error applying for leave. Please verify date range.')
    } finally {
      setLeaveSubmitting(false)
    }
  }

  // Handle Leave Cancel submit
  const handleLeaveCancel = async (leaveId: number) => {
    if (!window.confirm('Are you sure you want to cancel this leave request?')) return
    setLeavesLoading(true)
    try {
      await axios.put(`http://127.0.0.1:8000/leaves/cancel/${leaveId}`)
      fetchLeaves()
      fetchLeaveStats()
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.detail || 'Error cancelling leave request.')
    } finally {
      setLeavesLoading(false)
    }
  }

  // Handle Leave Approval
  const handleLeaveApprove = async (leaveId: number) => {
    setLeavesLoading(true)
    try {
      await axios.put(`http://127.0.0.1:8000/leaves/${leaveId}/approve`)
      fetchLeaves()
      fetchLeaveStats()
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.detail || 'Error approving leave request.')
    } finally {
      setLeavesLoading(false)
    }
  }

  // Handle Leave Reject
  const handleLeaveReject = async (leaveId: number) => {
    setLeavesLoading(true)
    try {
      await axios.put(`http://127.0.0.1:8000/leaves/${leaveId}/reject`)
      fetchLeaves()
      fetchLeaveStats()
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.detail || 'Error rejecting leave request.')
    } finally {
      setLeavesLoading(false)
    }
  }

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
        department_id: formData.department_id ? parseInt(formData.department_id) : null,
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
        department_id: formData.department_id ? parseInt(formData.department_id) : null,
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
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left font-medium transition-all duration-200 cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-850'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2H6a2 2 0 01-2-2v-4zM14 16a2 2 0 012-2h2a2 2 0 012 2v4a2 2 0 01-2 2h-2a2 2 0 01-2-2v-4z" /></svg>
              Dashboard
            </button>
            
            <button
              onClick={() => setActiveTab('workers')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left font-medium transition-all duration-200 cursor-pointer ${
                activeTab === 'workers'
                  ? 'bg-gradient-to-r from-violet-600/20 to-indigo-600/10 border border-violet-500/20 text-violet-400'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-850'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
              Workers Registry {isBlocked && <span className="text-[9px] bg-rose-500/10 border border-rose-500/20 px-1 rounded text-rose-400 ml-auto">lock</span>}
            </button>

            <button
              onClick={() => setActiveTab('attendance')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left font-medium transition-all duration-200 cursor-pointer ${
                activeTab === 'attendance'
                  ? 'bg-gradient-to-r from-violet-600/20 to-indigo-600/10 border border-violet-500/20 text-violet-400'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-850'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2-2v12a2 2 0 002 2z" /></svg>
              Attendance
            </button>

            <button
              onClick={() => setActiveTab('departments')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left font-medium transition-all duration-200 cursor-pointer ${
                activeTab === 'departments'
                  ? 'bg-gradient-to-r from-violet-600/20 to-indigo-600/10 border border-violet-500/20 text-violet-400'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-850'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
              Departments
            </button>

            <button
              onClick={() => setActiveTab('designations')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left font-medium transition-all duration-200 cursor-pointer ${
                activeTab === 'designations'
                  ? 'bg-gradient-to-r from-violet-600/20 to-indigo-600/10 border border-violet-500/20 text-violet-400'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-850'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
              Designations
            </button>

            <button
              onClick={() => setActiveTab('leaves')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left font-medium transition-all duration-200 cursor-pointer ${
                activeTab === 'leaves'
                  ? 'bg-gradient-to-r from-violet-600/20 to-indigo-600/10 border border-violet-500/20 text-violet-400'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-850'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2-2v12a2 2 0 002 2z" /></svg>
              Leave Requests
            </button>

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
          <h1 className="text-xl font-bold tracking-tight text-white m-0 py-0">
            {activeTab === 'dashboard' ? 'Dashboard' : activeTab === 'workers' ? 'Workers Registry' : activeTab === 'attendance' ? 'Attendance Management' : activeTab === 'departments' ? 'Department Management' : activeTab === 'designations' ? 'Designation Management' : 'Leave Management'}
          </h1>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/15">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
              Live Sync Active
            </span>
          </div>
        </header>

        {/* Content Body */}
        {activeTab === 'workers' && (
          isBlocked ? (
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
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-zinc-900 p-4 rounded-2xl border border-zinc-800">
                <div className="flex-1 flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <svg className="w-4 h-4 text-zinc-500 absolute left-3 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                    <input
                      type="text"
                      placeholder="Search workers by name or ID..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <select
                    value={selectedDept}
                    onChange={(e) => setSelectedDept(e.target.value)}
                    className="px-4 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-300 focus:outline-none focus:border-violet-500"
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

                {userRole !== 'supervisor' && (
                  <button
                    onClick={() => {
                      setFormData(initialFormState)
                      setSelectedWorkerId(null)
                      setSubmitError(null)
                      setIsAddModalOpen(true)
                    }}
                    className="flex items-center justify-center gap-2 px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-sm font-semibold text-white rounded-xl shadow-lg shadow-violet-500/10 cursor-pointer transition-all duration-150 active:scale-[0.98]"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                    Add Worker
                  </button>
                )}
              </div>

              {/* Workers Table */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm text-zinc-400">
                    <thead className="bg-zinc-950 text-xs font-semibold uppercase tracking-wider text-zinc-500 border-b border-zinc-800">
                      <tr>
                        <th className="px-6 py-4">Employee</th>
                        <th className="px-6 py-4">Department & Role</th>
                        <th className="px-6 py-4">Phone</th>
                        <th className="px-6 py-4">Join Date</th>
                        <th className="px-6 py-4">Salary</th>
                        <th className="px-6 py-4">Status</th>
                        {userRole !== 'supervisor' && <th className="px-6 py-4 text-right">Actions</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-850">
                      {loading ? (
                        <tr>
                          <td colSpan={7} className="px-6 py-10 text-center text-zinc-500">
                            <span className="inline-block w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin mr-3 align-middle"></span>
                            Loading workers...
                          </td>
                        </tr>
                      ) : workers.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-6 py-10 text-center text-zinc-500">
                            No worker records found.
                          </td>
                        </tr>
                      ) : (
                        workers.map((worker) => (
                          <tr key={worker.worker_id} className="hover:bg-zinc-850/30 transition-colors">
                            <td className="px-6 py-4 font-medium text-white">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-full bg-violet-600/10 border border-violet-500/10 flex items-center justify-center font-semibold text-violet-400 text-xs">
                                  {worker.first_name.charAt(0)}{worker.last_name.charAt(0)}
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-zinc-200 font-semibold">{worker.first_name} {worker.last_name}</span>
                                  <span className="text-zinc-500 text-xs">{worker.employee_no}</span>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-zinc-300">
                              <div className="flex flex-col">
                                <span>{worker.designation}</span>
                                <span className="text-zinc-500 text-xs">{worker.department}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-zinc-300">{worker.phone}</td>
                            <td className="px-6 py-4 text-zinc-350">{worker.join_date}</td>
                            <td className="px-6 py-4 text-zinc-300">${worker.salary.toLocaleString()}</td>
                            <td className="px-6 py-4">
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                                worker.status === 'Active'
                                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                  : 'bg-zinc-850 text-zinc-500 border-zinc-800'
                              }`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${worker.status === 'Active' ? 'bg-emerald-500' : 'bg-zinc-650'}`}></span>
                                {worker.status}
                              </span>
                            </td>
                            {userRole !== 'supervisor' && (
                              <td className="px-6 py-4 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    onClick={() => {
                                      setFormData({
                                        employee_no: worker.employee_no,
                                        first_name: worker.first_name,
                                        last_name: worker.last_name,
                                        gender: worker.gender,
                                        date_of_birth: worker.date_of_birth,
                                        phone: worker.phone,
                                        email: worker.email || '',
                                        address: worker.address,
                                        department_id: (worker as any).department_id ? (worker as any).department_id.toString() : '',
                                        department: worker.department,
                                        designation_id: (worker as any).designation_id ? (worker as any).designation_id.toString() : '',
                                        designation: worker.designation,
                                        salary: worker.salary.toString(),
                                        join_date: worker.join_date,
                                        status: worker.status
                                      })
                                      setSelectedWorkerId(worker.worker_id)
                                      setSubmitError(null)
                                      setIsEditModalOpen(true)
                                    }}
                                    className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg cursor-pointer transition-colors"
                                    title="Edit Profile"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                                  </button>
                                  <button
                                    onClick={() => {
                                      setSelectedWorkerId(worker.worker_id)
                                      setIsDeleteModalOpen(true)
                                    }}
                                    className="p-1.5 text-zinc-550 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg cursor-pointer transition-colors"
                                    title="Delete Worker"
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
          )
        )}

        {/* Dashboard Tab View */}
        {activeTab === 'dashboard' && (
          <div className="flex-1 p-8 space-y-6 max-w-7xl w-full mx-auto">
            {/* Quick Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {/* Headcount */}
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Total Headcount</span>
                  <span className="text-3xl font-bold text-white tracking-tight">{workers.length || '0'}</span>
                </div>
                <div className="p-3 rounded-xl bg-violet-500/10 text-violet-400 border border-violet-500/10">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                </div>
              </div>

              {/* Active Workers */}
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Active Employees</span>
                  <span className="text-3xl font-bold text-white tracking-tight">
                    {workers.filter(w => w.status === 'Active').length}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/10">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
              </div>

              {/* Salary Spent */}
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Estimated Monthly Budget</span>
                  <span className="text-3xl font-bold text-white tracking-tight">
                    ${workers.reduce((acc, w) => acc + w.salary, 0).toLocaleString()}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/10">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
              </div>

              {/* Departments count */}
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Departments</span>
                  <span className="text-3xl font-bold text-white tracking-tight">
                    {new Set(workers.map(w => w.department)).size || '0'}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/10">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                </div>
              </div>
            </div>

            {/* Leaves Overview section */}
            {(userRole === 'manager' || userRole === 'hr_officer') && (
              <div className="space-y-4">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400 m-0">Leave Management Overview</h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  {/* Today on Leave */}
                  <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                    <div className="space-y-1">
                      <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Today on Leave</span>
                      <span className="text-3xl font-bold text-white tracking-tight">{todayOnLeaveCount}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-violet-500/10 text-violet-400 border border-violet-500/10">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                    </div>
                  </div>

                  {/* Pending Leave Requests */}
                  <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                    <div className="space-y-1">
                      <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Pending Leave Requests</span>
                      <span className="text-3xl font-bold text-amber-400 tracking-tight">{pendingLeaveCount}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/10">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                    </div>
                  </div>

                  {/* Approved This Month */}
                  <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                    <div className="space-y-1">
                      <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Approved This Month</span>
                      <span className="text-3xl font-bold text-emerald-400 tracking-tight">{approvedThisMonth}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/10">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    </div>
                  </div>

                  {/* Rejected This Month */}
                  <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                    <div className="space-y-1">
                      <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Rejected This Month</span>
                      <span className="text-3xl font-bold text-rose-400 tracking-tight">{rejectedThisMonth}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/10">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    </div>
                  </div>
                </div>

                {/* Leave Rate by Department breakdown */}
                {userRole === 'manager' && leaveStatsDept.length > 0 && (
                  <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400 block">Today's Leave Count by Department</span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      {leaveStatsDept.map(stat => (
                        <div key={stat.department} className="bg-zinc-950 p-4 rounded-xl border border-zinc-850 flex justify-between items-center">
                          <span className="text-zinc-400 text-xs font-medium">{stat.department}</span>
                          <span className="px-2 py-0.5 rounded bg-violet-500/10 border border-violet-500/20 text-xs font-semibold text-violet-400">{stat.count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Visual Welcome Board */}
            <div className="p-8 rounded-3xl bg-gradient-to-r from-violet-900/40 via-indigo-900/20 to-zinc-900 border border-violet-850/30 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-white m-0">Welcome to GarmentOS Dashboard</h2>
                <p className="text-zinc-400 text-sm max-w-xl">
                  Real-time factory floor automation and personnel management. Quick access to daily attendance, staff registries, and financial tracking metrics. Select a section on the left menu to get started.
                </p>
              </div>
              <div className="flex gap-4">
                <button
                  onClick={() => setActiveTab('attendance')}
                  className="px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white shadow-lg shadow-violet-500/15 cursor-pointer transition-colors"
                >
                  Manage Attendance
                </button>
                <button
                  onClick={() => setActiveTab('workers')}
                  className="px-5 py-3 rounded-xl border border-zinc-800 hover:bg-zinc-800 text-sm font-semibold text-zinc-300 transition-colors cursor-pointer"
                >
                  View Employees
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Attendance Tab View */}
        {activeTab === 'attendance' && (
          <div className="flex-1 p-8 space-y-6 max-w-7xl w-full mx-auto">
            {/* Error Alert */}
            {attendanceError && (
              <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-start gap-3 text-rose-400 text-sm">
                <svg className="w-5 h-5 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <div>
                  <span className="font-semibold block">Error Fetching Data</span>
                  <span>{attendanceError}</span>
                  <button onClick={fetchAttendance} className="underline block mt-2 text-rose-300 hover:text-white transition-colors">
                    Try Reconnecting
                  </button>
                </div>
              </div>
            )}

            {/* Dynamic Dashboard Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {/* Present */}
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Present</span>
                  <span className="text-3xl font-bold text-emerald-400 tracking-tight">
                    {attendanceList.filter(a => a.status === 'present').length}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/10">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
              </div>

              {/* Absent */}
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Absent</span>
                  <span className="text-3xl font-bold text-rose-400 tracking-tight">
                    {attendanceList.filter(a => a.status === 'absent').length}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/10">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
              </div>

              {/* Leave */}
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">On Leave</span>
                  <span className="text-3xl font-bold text-blue-400 tracking-tight">
                    {attendanceList.filter(a => a.status === 'leave').length}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/10">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                </div>
              </div>

              {/* Half Day */}
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Half Day / Late</span>
                  <span className="text-3xl font-bold text-amber-400 tracking-tight">
                    {attendanceList.filter(a => a.status === 'half-day' || a.status === 'late').length}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/10">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
              </div>
            </div>

            {/* Attendance Actions toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-zinc-900 p-4 rounded-2xl border border-zinc-800">
              <div className="flex-1 flex flex-col md:flex-row gap-3">
                {/* Search */}
                <div className="relative flex-1">
                  <svg className="w-4 h-4 text-zinc-500 absolute left-3 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  <input
                    type="text"
                    placeholder="Search by worker name or employee no..."
                    value={attendanceSearch}
                    onChange={(e) => setAttendanceSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                  />
                </div>

                {/* Date Filter */}
                <input
                  type="date"
                  value={attendanceDateFilter}
                  onChange={(e) => setAttendanceDateFilter(e.target.value)}
                  className="px-4 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-300 focus:outline-none focus:border-violet-500"
                />

                {/* Status Filter */}
                <select
                  value={attendanceStatusFilter}
                  onChange={(e) => setAttendanceStatusFilter(e.target.value)}
                  className="px-4 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-300 focus:outline-none focus:border-violet-500"
                >
                  <option value="">All Statuses</option>
                  <option value="present">Present</option>
                  <option value="absent">Absent</option>
                  <option value="late">Late</option>
                  <option value="half-day">Half Day</option>
                  <option value="leave">Leave</option>
                </select>
              </div>

              <div className="flex gap-2 shrink-0">
                {/* Export CSV button */}
                <button
                  onClick={() => {
                    const headers = ['Employee No', 'Name', 'Date', 'Check In', 'Check Out', 'Status', 'Overtime Hours', 'Note']
                    const rows = attendanceList.map(record => [
                      record.worker?.employee_no || 'N/A',
                      `${record.worker?.first_name || ''} ${record.worker?.last_name || ''}`,
                      record.date,
                      record.check_in || 'N/A',
                      record.check_out || 'N/A',
                      record.status,
                      record.overtime_hours || '0.00',
                      record.note || ''
                    ])

                    const csvContent = "data:text/csv;charset=utf-8," 
                      + [headers.join(','), ...rows.map(e => e.map(val => `"${val.toString().replace(/"/g, '""')}"`).join(','))].join('\n')

                    const encodedUri = encodeURI(csvContent)
                    const link = document.createElement("a")
                    link.setAttribute("href", encodedUri)
                    link.setAttribute("download", `attendance_export_${attendanceDateFilter || 'all'}.csv`)
                    document.body.appendChild(link)
                    link.click()
                    document.body.removeChild(link)
                  }}
                  disabled={attendanceList.length === 0}
                  className="flex items-center justify-center gap-2 px-4 py-2 border border-zinc-800 hover:bg-zinc-800 disabled:opacity-50 text-sm font-semibold text-zinc-300 rounded-xl transition-all cursor-pointer"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                  Export CSV
                </button>

                {userRole !== 'store_keeper' && (
                  <button
                    onClick={() => {
                      setAttendanceForm({
                        worker_id: workers.length > 0 ? workers[0].worker_id.toString() : '',
                        date: new Date().toISOString().split('T')[0],
                        check_in: '08:00',
                        check_out: '17:00',
                        status: 'present',
                        overtime_hours: '0.00',
                        note: ''
                      })
                      setSelectedAttendanceId(null)
                      setAttendanceSubmitError(null)
                      setIsAddAttendanceOpen(true)
                    }}
                    className="flex items-center justify-center gap-2 px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-sm font-semibold text-white rounded-xl shadow-lg shadow-violet-500/10 cursor-pointer transition-all duration-150 active:scale-[0.98]"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                    Log Attendance
                  </button>
                )}
              </div>
            </div>

            {/* Attendance Table */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm text-zinc-400">
                  <thead className="bg-zinc-950 text-xs font-semibold uppercase tracking-wider text-zinc-500 border-b border-zinc-800">
                    <tr>
                      <th className="px-6 py-4">Worker</th>
                      <th className="px-6 py-4">Date</th>
                      <th className="px-6 py-4">Check In</th>
                      <th className="px-6 py-4">Check Out</th>
                      <th className="px-6 py-4">Overtime (Hrs)</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Notes</th>
                      {userRole !== 'store_keeper' && <th className="px-6 py-4 text-right">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-850">
                    {attendanceLoading ? (
                      <tr>
                        <td colSpan={8} className="px-6 py-10 text-center text-zinc-500">
                          <span className="inline-block w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin mr-3 align-middle"></span>
                          Loading records...
                        </td>
                      </tr>
                    ) : attendanceList.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-6 py-10 text-center text-zinc-500">
                          No attendance records found for this date.
                        </td>
                      </tr>
                    ) : (
                      attendanceList.map((record) => (
                        <tr key={record.id} className="hover:bg-zinc-850/30 transition-colors">
                          <td className="px-6 py-4 font-medium text-white">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-violet-600/10 border border-violet-500/10 flex items-center justify-center font-semibold text-violet-400 text-xs capitalize">
                                {record.worker?.first_name.charAt(0)}{record.worker?.last_name.charAt(0)}
                              </div>
                              <div className="flex flex-col">
                                <span className="text-zinc-200 font-semibold">{record.worker?.first_name} {record.worker?.last_name}</span>
                                <span className="text-zinc-500 text-xs">{record.worker?.employee_no} • {record.worker?.designation}</span>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-zinc-300 font-mono">{record.date}</td>
                          <td className="px-6 py-4 text-zinc-300 font-mono">{record.check_in ? record.check_in.substring(0, 5) : '-'}</td>
                          <td className="px-6 py-4 text-zinc-300 font-mono">{record.check_out ? record.check_out.substring(0, 5) : '-'}</td>
                          <td className="px-6 py-4 text-zinc-300 font-mono">{record.overtime_hours > 0 ? `${record.overtime_hours}` : '-'}</td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border capitalize ${
                              record.status === 'present'
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                : record.status === 'absent'
                                ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                                : record.status === 'leave'
                                ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                                : record.status === 'half-day'
                                ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
                            }`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${
                                record.status === 'present' ? 'bg-emerald-500' :
                                record.status === 'absent' ? 'bg-rose-500' :
                                record.status === 'leave' ? 'bg-blue-500' : 'bg-amber-500'
                              }`}></span>
                              {record.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-zinc-450 text-xs italic truncate max-w-[150px]" title={record.note}>
                            {record.note || '-'}
                          </td>
                          {userRole !== 'store_keeper' && (
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => {
                                    setAttendanceForm({
                                      worker_id: record.worker_id.toString(),
                                      date: record.date,
                                      check_in: record.check_in ? record.check_in.substring(0, 5) : '',
                                      check_out: record.check_out ? record.check_out.substring(0, 5) : '',
                                      status: record.status,
                                      overtime_hours: record.overtime_hours.toString(),
                                      note: record.note || ''
                                    })
                                    setSelectedAttendanceId(record.id)
                                    setAttendanceSubmitError(null)
                                    setIsEditAttendanceOpen(true)
                                  }}
                                  className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg cursor-pointer transition-colors"
                                  title="Edit Attendance"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                                </button>
                                <button
                                  onClick={() => {
                                    setSelectedAttendanceId(record.id)
                                    setAttendanceSubmitError(null)
                                    setIsDeleteAttendanceOpen(true)
                                  }}
                                  className="p-1.5 text-zinc-550 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg cursor-pointer transition-colors"
                                  title="Delete Record"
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
        )}

        {/* Departments Tab View */}
        {activeTab === 'departments' && (
          <div className="flex-1 p-8 space-y-6 max-w-7xl w-full mx-auto">
            {/* Error Alert */}
            {departmentsError && (
              <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-start gap-3 text-rose-400 text-sm">
                <svg className="w-5 h-5 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <div>
                  <span className="font-semibold block">Error Fetching Data</span>
                  <span>{departmentsError}</span>
                  <button onClick={fetchDepartments} className="underline block mt-2 text-rose-300 hover:text-white transition-colors">
                    Try Reconnecting
                  </button>
                </div>
              </div>
            )}

            {/* Quick Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Total Departments */}
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Total Departments</span>
                  <span className="text-3xl font-bold text-white tracking-tight">{departmentsList.length}</span>
                </div>
                <div className="p-3 rounded-xl bg-violet-500/10 text-violet-400 border border-violet-500/10">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                </div>
              </div>

              {/* Active Departments */}
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Active Status</span>
                  <span className="text-3xl font-bold text-white tracking-tight">
                    {departmentsList.filter(d => d.is_active).length}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/10">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
              </div>

              {/* Total Factory Locations */}
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Unique Floors/Locations</span>
                  <span className="text-3xl font-bold text-white tracking-tight">
                    {new Set(departmentsList.map(d => d.location).filter(Boolean)).size}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/10">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                </div>
              </div>
            </div>

            {/* Departments Actions toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-zinc-900 p-4 rounded-2xl border border-zinc-800">
              <div className="flex-1 flex flex-col sm:flex-row gap-3">
                {/* Search */}
                <div className="relative flex-1">
                  <svg className="w-4 h-4 text-zinc-500 absolute left-3 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  <input
                    type="text"
                    placeholder="Search departments by name, code or manager..."
                    value={departmentSearch}
                    onChange={(e) => setDepartmentSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                  />
                </div>

                {/* Status Filter */}
                <select
                  value={departmentActiveFilter}
                  onChange={(e) => setDepartmentActiveFilter(e.target.value)}
                  className="px-4 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-300 focus:outline-none focus:border-violet-500"
                >
                  <option value="">All Statuses</option>
                  <option value="active">Active Only</option>
                  <option value="inactive">Inactive Only</option>
                </select>
              </div>

              {userRole !== 'store_keeper' && userRole !== 'supervisor' && (
                <button
                  onClick={() => {
                    setDepartmentForm({
                      department_name: '',
                      department_code: '',
                      description: '',
                      manager_name: '',
                      location: '',
                      is_active: true
                    })
                    setSelectedDepartmentId(null)
                    setDepartmentSubmitError(null)
                    setIsAddDepartmentOpen(true)
                  }}
                  className="flex items-center justify-center gap-2 px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-sm font-semibold text-white rounded-xl shadow-lg shadow-violet-500/10 cursor-pointer transition-all duration-150 active:scale-[0.98]"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                  Add Department
                </button>
              )}
            </div>

            {/* Departments Table */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm text-zinc-400">
                  <thead className="bg-zinc-950 text-xs font-semibold uppercase tracking-wider text-zinc-500 border-b border-zinc-800">
                    <tr>
                      <th className="px-6 py-4">Department Name</th>
                      <th className="px-6 py-4">Code</th>
                      <th className="px-6 py-4">Manager</th>
                      <th className="px-6 py-4">Location</th>
                      <th className="px-6 py-4 text-center">Assigned Workers</th>
                      <th className="px-6 py-4">Status</th>
                      {userRole !== 'store_keeper' && userRole !== 'supervisor' && <th className="px-6 py-4 text-right">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-850">
                    {departmentsLoading ? (
                      <tr>
                        <td colSpan={7} className="px-6 py-10 text-center text-zinc-500">
                          <span className="inline-block w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin mr-3 align-middle"></span>
                          Loading departments...
                        </td>
                      </tr>
                    ) : departmentsList.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-6 py-10 text-center text-zinc-500">
                          No departments found.
                        </td>
                      </tr>
                    ) : (
                      departmentsList
                        .filter(d => {
                          if (departmentActiveFilter === 'active') return d.is_active
                          if (departmentActiveFilter === 'inactive') return !d.is_active
                          return true
                        })
                        .map((dept) => (
                          <tr key={dept.department_id} className="hover:bg-zinc-850/30 transition-colors">
                            <td className="px-6 py-4 font-semibold text-white">
                              <div className="flex flex-col">
                                <span className="text-zinc-200 font-semibold">{dept.department_name}</span>
                                <span className="text-zinc-500 text-xs font-normal truncate max-w-[200px]" title={dept.description}>
                                  {dept.description || 'No description'}
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-zinc-300 font-mono">{dept.department_code}</td>
                            <td className="px-6 py-4 text-zinc-300">{dept.manager_name || 'N/A'}</td>
                            <td className="px-6 py-4 text-zinc-300">{dept.location || 'N/A'}</td>
                            <td className="px-6 py-4 text-center text-zinc-200 font-semibold font-mono">{dept.worker_count}</td>
                            <td className="px-6 py-4">
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                                dept.is_active
                                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                  : 'bg-zinc-850 text-zinc-500 border-zinc-800'
                              }`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${dept.is_active ? 'bg-emerald-500' : 'bg-zinc-650'}`}></span>
                                {dept.is_active ? 'Active' : 'Inactive'}
                              </span>
                            </td>
                            {userRole !== 'store_keeper' && userRole !== 'supervisor' && (
                              <td className="px-6 py-4 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    onClick={() => {
                                      setDepartmentForm({
                                        department_name: dept.department_name,
                                        department_code: dept.department_code,
                                        description: dept.description || '',
                                        manager_name: dept.manager_name || '',
                                        location: dept.location || '',
                                        is_active: dept.is_active
                                      })
                                      setSelectedDepartmentId(dept.department_id)
                                      setDepartmentSubmitError(null)
                                      setIsEditDepartmentOpen(true)
                                    }}
                                    className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg cursor-pointer transition-colors"
                                    title="Edit Department"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                                  </button>
                                  <button
                                    onClick={() => {
                                      setSelectedDepartmentId(dept.department_id)
                                      setDepartmentSubmitError(null)
                                      setIsDeleteDepartmentOpen(true)
                                    }}
                                    className="p-1.5 text-zinc-550 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg cursor-pointer transition-colors"
                                    title="Delete Department"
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

        {/* Designations Tab View */}
        {activeTab === 'designations' && (
          <div className="flex-1 p-8 space-y-6 max-w-7xl w-full mx-auto">
            {/* Error Alert */}
            {designationsError && (
              <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-start gap-3 text-rose-400 text-sm">
                <svg className="w-5 h-5 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <div>
                  <span className="font-semibold block">Error Fetching Data</span>
                  <span>{designationsError}</span>
                  <button onClick={fetchDesignations} className="underline block mt-2 text-rose-300 hover:text-white transition-colors">
                    Try Reconnecting
                  </button>
                </div>
              </div>
            )}

            {/* Quick Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Total Designations */}
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Total Designations</span>
                  <span className="text-3xl font-bold text-white tracking-tight">{designationsList.length}</span>
                </div>
                <div className="p-3 rounded-xl bg-violet-500/10 text-violet-400 border border-violet-500/10">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                </div>
              </div>

              {/* Active Designations */}
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Active Roles</span>
                  <span className="text-3xl font-bold text-white tracking-tight">
                    {designationsList.filter(d => d.is_active).length}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/10">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
              </div>

              {/* Average Base Salary */}
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Average Designation Salary</span>
                  <span className="text-3xl font-bold text-white tracking-tight">
                    ${designationsList.length > 0
                      ? (designationsList.reduce((acc, curr) => acc + parseFloat(curr.basic_salary), 0) / designationsList.length).toFixed(2)
                      : '0.00'
                    }
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/10">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
              </div>
            </div>

            {/* Designations Actions toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-zinc-900 p-4 rounded-2xl border border-zinc-800">
              <div className="flex-1 flex flex-col sm:flex-row gap-3">
                {/* Search */}
                <div className="relative flex-1">
                  <svg className="w-4 h-4 text-zinc-500 absolute left-3 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  <input
                    type="text"
                    placeholder="Search designations by name, code..."
                    value={designationSearch}
                    onChange={(e) => setDesignationSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                  />
                </div>

                {/* Department Filter */}
                <select
                  value={designationDeptFilter}
                  onChange={(e) => setDesignationDeptFilter(e.target.value)}
                  className="px-4 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-300 focus:outline-none focus:border-violet-500"
                >
                  <option value="">All Departments</option>
                  {departmentsList.map(dept => (
                    <option key={dept.department_id} value={dept.department_id}>
                      {dept.department_name}
                    </option>
                  ))}
                </select>
              </div>

              {userRole !== 'store_keeper' && userRole !== 'supervisor' && (
                <button
                  onClick={() => {
                    setDesignationForm({
                      designation_name: '',
                      designation_code: '',
                      department_id: departmentsList[0]?.department_id?.toString() || '',
                      basic_salary: '',
                      overtime_rate: '',
                      description: '',
                      is_active: true
                    })
                    setSelectedDesignationId(null)
                    setDesignationSubmitError(null)
                    setIsAddDesignationOpen(true)
                  }}
                  className="flex items-center justify-center gap-2 px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-sm font-semibold text-white rounded-xl shadow-lg shadow-violet-500/10 cursor-pointer transition-all duration-150 active:scale-[0.98]"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                  Add Designation
                </button>
              )}
            </div>

            {/* Designations Table */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm text-zinc-400">
                  <thead className="bg-zinc-950 text-xs font-semibold uppercase tracking-wider text-zinc-500 border-b border-zinc-800">
                    <tr>
                      <th className="px-6 py-4">Designation Name</th>
                      <th className="px-6 py-4">Code</th>
                      <th className="px-6 py-4">Department</th>
                      <th className="px-6 py-4">Basic Salary</th>
                      <th className="px-6 py-4">Overtime Rate</th>
                      <th className="px-6 py-4 text-center">Workers Headcount</th>
                      <th className="px-6 py-4">Status</th>
                      {userRole !== 'store_keeper' && userRole !== 'supervisor' && <th className="px-6 py-4 text-right">Actions</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-850">
                    {designationsLoading ? (
                      <tr>
                        <td colSpan={8} className="px-6 py-10 text-center text-zinc-500">
                          <span className="inline-block w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin mr-3 align-middle"></span>
                          Loading designations...
                        </td>
                      </tr>
                    ) : designationsList.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-6 py-10 text-center text-zinc-500">
                          No designations found.
                        </td>
                      </tr>
                    ) : (
                      designationsList.map((desig) => (
                        <tr key={desig.designation_id} className="hover:bg-zinc-850/30 transition-colors">
                          <td className="px-6 py-4 font-semibold text-white">
                            <div className="flex flex-col">
                              <span className="text-zinc-200 font-semibold">{desig.designation_name}</span>
                              <span className="text-zinc-500 text-xs font-normal truncate max-w-[200px]" title={desig.description}>
                                {desig.description || 'No description'}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-zinc-300 font-mono">{desig.designation_code}</td>
                          <td className="px-6 py-4 text-zinc-300">
                            <span className="px-2 py-1 rounded bg-zinc-800 border border-zinc-700 text-xs text-zinc-200">
                              {desig.department?.department_name || 'N/A'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-zinc-200 font-mono font-semibold">${parseFloat(desig.basic_salary).toFixed(2)}</td>
                          <td className="px-6 py-4 text-zinc-300 font-mono">${parseFloat(desig.overtime_rate).toFixed(2)}/hr</td>
                          <td className="px-6 py-4 text-center text-zinc-200 font-semibold font-mono">{desig.worker_count}</td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
                              desig.is_active
                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                : 'bg-zinc-850 text-zinc-500 border-zinc-800'
                            }`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${desig.is_active ? 'bg-emerald-500' : 'bg-zinc-650'}`}></span>
                              {desig.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          {userRole !== 'store_keeper' && userRole !== 'supervisor' && (
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                  <button
                                    onClick={() => {
                                      setDesignationForm({
                                        designation_name: desig.designation_name,
                                        designation_code: desig.designation_code,
                                        department_id: desig.department_id.toString(),
                                        basic_salary: desig.basic_salary.toString(),
                                        overtime_rate: desig.overtime_rate.toString(),
                                        description: desig.description || '',
                                        is_active: desig.is_active
                                      })
                                      setSelectedDesignationId(desig.designation_id)
                                      setDesignationSubmitError(null)
                                      setIsEditDesignationOpen(true)
                                    }}
                                    className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg cursor-pointer transition-colors"
                                    title="Edit Designation"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                                  </button>
                                  <button
                                    onClick={() => {
                                      setSelectedDesignationId(desig.designation_id)
                                      setDesignationSubmitError(null)
                                      setIsDeleteDesignationOpen(true)
                                    }}
                                    className="p-1.5 text-zinc-550 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg cursor-pointer transition-colors"
                                    title="Delete Designation"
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

        {/* Leaves Tab View */}
        {activeTab === 'leaves' && (
          <div className="flex-1 p-8 space-y-6 max-w-7xl w-full mx-auto">
            {/* Error Alert */}
            {leavesError && (
              <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-start gap-3 text-rose-400 text-sm">
                <svg className="w-5 h-5 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <div>
                  <span className="font-semibold block">Error Fetching Leaves</span>
                  <span>{leavesError}</span>
                  <button onClick={fetchLeaves} className="underline block mt-2 text-rose-300 hover:text-white transition-colors">
                    Try Reconnecting
                  </button>
                </div>
              </div>
            )}

            {/* Quick Metrics for HR and Manager */}
            {(userRole === 'manager' || userRole === 'hr_officer') && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                  <div className="space-y-1">
                    <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Today on Leave</span>
                    <span className="text-3xl font-bold text-white tracking-tight">{todayOnLeaveCount}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-violet-500/10 text-violet-400 border border-violet-500/10">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                  </div>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                  <div className="space-y-1">
                    <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Pending Requests</span>
                    <span className="text-3xl font-bold text-amber-400 tracking-tight">{pendingLeaveCount}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/10">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                  </div>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                  <div className="space-y-1">
                    <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Approved This Month</span>
                    <span className="text-3xl font-bold text-emerald-400 tracking-tight">{approvedThisMonth}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/10">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </div>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                  <div className="space-y-1">
                    <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Rejected This Month</span>
                    <span className="text-3xl font-bold text-rose-400 tracking-tight">{rejectedThisMonth}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/10">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </div>
                </div>
              </div>
            )}

            {/* Department stats block for Managers */}
            {userRole === 'manager' && leaveStatsDept.length > 0 && (
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-4">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-400 m-0">Today's Leave Rate by Department</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                  {leaveStatsDept.map(stat => (
                    <div key={stat.department} className="bg-zinc-950 p-4 rounded-xl border border-zinc-850 flex flex-col justify-between">
                      <span className="text-zinc-400 text-xs font-medium">{stat.department}</span>
                      <span className="text-lg font-bold text-white mt-2">{stat.count} on leave</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actions toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-zinc-900 p-4 rounded-2xl border border-zinc-800">
              <div className="flex-1 flex flex-col sm:flex-row gap-3">
                {/* Search */}
                <div className="relative flex-1">
                  <svg className="w-4 h-4 text-zinc-500 absolute left-3 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  <input
                    type="text"
                    placeholder="Search by worker name, reason..."
                    value={leaveSearch}
                    onChange={(e) => setLeaveSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                  />
                </div>

                {/* Status Filter */}
                {userRole !== 'worker' && (
                  <select
                    value={leaveStatusFilter}
                    onChange={(e) => setLeaveStatusFilter(e.target.value)}
                    className="px-4 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-300 focus:outline-none focus:border-violet-500"
                  >
                    <option value="">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                )}

                {/* Type Filter */}
                <select
                  value={leaveTypeFilter}
                  onChange={(e) => setLeaveTypeFilter(e.target.value)}
                  className="px-4 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-300 focus:outline-none focus:border-violet-500"
                >
                  <option value="">All Leave Types</option>
                  <option value="Annual Leave">Annual Leave</option>
                  <option value="Medical Leave">Medical Leave</option>
                  <option value="Casual Leave">Casual Leave</option>
                  <option value="Maternity Leave">Maternity Leave</option>
                  <option value="Emergency Leave">Emergency Leave</option>
                  <option value="No Pay Leave">No Pay Leave</option>
                </select>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => {
                    const csvContent = "data:text/csv;charset=utf-8," 
                      + ["Worker,Type,Start Date,End Date,Days,Reason,Status"].join(",") + "\n"
                      + leavesList.map(l => [
                          `"${l.worker?.first_name || 'My'} ${l.worker?.last_name || 'Request'}"`,
                          `"${l.leave_type}"`,
                          `"${l.start_date}"`,
                          `"${l.end_date}"`,
                          l.total_days,
                          `"${l.reason || ''}"`,
                          `"${l.status}"`
                        ].join(",")).join("\n");
                    const encodedUri = encodeURI(csvContent);
                    const link = document.createElement("a");
                    link.setAttribute("href", encodedUri);
                    link.setAttribute("download", "leave_report.csv");
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }}
                  className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl text-sm font-semibold text-zinc-300 transition-colors cursor-pointer"
                >
                  Export CSV
                </button>
                <button
                  onClick={() => {
                    setLeaveForm({
                      worker_id: userRole === 'worker' ? '' : (workers[0]?.worker_id?.toString() || ''),
                      leave_type: 'Annual Leave',
                      start_date: new Date().toISOString().split('T')[0],
                      end_date: new Date().toISOString().split('T')[0],
                      reason: '',
                      attachment: ''
                    })
                    setLeaveSubmitError(null)
                    setIsApplyLeaveOpen(true)
                  }}
                  className="flex items-center justify-center gap-2 px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-sm font-semibold text-white rounded-xl shadow-lg shadow-violet-500/10 cursor-pointer transition-all duration-150 active:scale-[0.98]"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                  Apply Leave
                </button>
              </div>
            </div>

            {/* Leaves Table */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm text-zinc-400">
                  <thead className="bg-zinc-950 text-xs font-semibold uppercase tracking-wider text-zinc-500 border-b border-zinc-800">
                    <tr>
                      <th className="px-6 py-4">Employee</th>
                      <th className="px-6 py-4">Leave Type</th>
                      <th className="px-6 py-4">Duration</th>
                      <th className="px-6 py-4 text-center">Total Days</th>
                      <th className="px-6 py-4">Reason</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-850">
                    {leavesLoading ? (
                      <tr>
                        <td colSpan={7} className="px-6 py-10 text-center text-zinc-500">
                          <span className="inline-block w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin mr-3 align-middle"></span>
                          Loading leave requests...
                        </td>
                      </tr>
                    ) : leavesList.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-6 py-10 text-center text-zinc-500">
                          No leave requests found.
                        </td>
                      </tr>
                    ) : (
                      leavesList
                        .filter(l => {
                          if (leaveTypeFilter && l.leave_type !== leaveTypeFilter) return false;
                          if (leaveSearch) {
                            const search = leaveSearch.toLowerCase()
                            const matchesWorker = l.worker 
                              ? `${l.worker.first_name} ${l.worker.last_name} ${l.worker.employee_no}`.toLowerCase().includes(search)
                              : false
                            const matchesReason = l.reason ? l.reason.toLowerCase().includes(search) : false
                            return matchesWorker || matchesReason
                          }
                          return true;
                        })
                        .map((leaveItem) => (
                          <tr key={leaveItem.leave_id} className="hover:bg-zinc-850/30 transition-colors">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center font-bold text-zinc-300 capitalize text-xs">
                                  {leaveItem.worker?.first_name?.charAt(0) || 'E'}
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-zinc-200 font-semibold">{leaveItem.worker?.first_name} {leaveItem.worker?.last_name}</span>
                                  <span className="text-zinc-500 text-xs">{leaveItem.worker?.employee_no} • {leaveItem.worker?.designation}</span>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <span className="px-2 py-1 rounded bg-zinc-800 border border-zinc-700 text-xs text-zinc-200 font-medium">
                                {leaveItem.leave_type}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-zinc-300 font-mono text-xs">
                              {leaveItem.start_date} to {leaveItem.end_date}
                            </td>
                            <td className="px-6 py-4 text-center text-zinc-200 font-semibold font-mono">{leaveItem.total_days} d</td>
                            <td className="px-6 py-4 text-zinc-400 max-w-[200px] truncate" title={leaveItem.reason}>
                              {leaveItem.reason || '-'}
                            </td>
                            <td className="px-6 py-4">
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border capitalize ${
                                leaveItem.status === 'approved'
                                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                  : leaveItem.status === 'rejected'
                                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                                  : leaveItem.status === 'cancelled'
                                  ? 'bg-zinc-850 text-zinc-500 border-zinc-800'
                                  : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                              }`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${
                                  leaveItem.status === 'approved' ? 'bg-emerald-500' :
                                  leaveItem.status === 'rejected' ? 'bg-rose-500' :
                                  leaveItem.status === 'cancelled' ? 'bg-zinc-600' : 'bg-amber-500'
                                }`}></span>
                                {leaveItem.status}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                {leaveItem.status === 'pending' && (
                                  <>
                                    {(userRole === 'manager' || userRole === 'hr_officer') ? (
                                      <>
                                        <button
                                          onClick={() => handleLeaveApprove(leaveItem.leave_id)}
                                          className="px-2.5 py-1 bg-emerald-600/10 border border-emerald-500/20 hover:bg-emerald-600 hover:text-white rounded-lg text-xs font-semibold text-emerald-400 cursor-pointer transition-all"
                                          title="Approve"
                                        >
                                          Approve
                                        </button>
                                        <button
                                          onClick={() => handleLeaveReject(leaveItem.leave_id)}
                                          className="px-2.5 py-1 bg-rose-600/10 border border-rose-500/20 hover:bg-rose-600 hover:text-white rounded-lg text-xs font-semibold text-rose-400 cursor-pointer transition-all"
                                          title="Reject"
                                        >
                                          Reject
                                        </button>
                                      </>
                                    ) : (
                                      <button
                                        onClick={() => handleLeaveCancel(leaveItem.leave_id)}
                                        className="px-2.5 py-1 bg-zinc-800 border border-zinc-700 hover:bg-rose-500/10 hover:text-rose-400 hover:border-rose-500/20 rounded-lg text-xs font-semibold text-zinc-400 cursor-pointer transition-all"
                                        title="Cancel request"
                                      >
                                        Cancel
                                      </button>
                                    )}
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
        )}

        {/* Inventory Tab View */}
        {activeTab === 'inventory' && (
          <div className="flex-1 p-8 space-y-6 max-w-7xl w-full mx-auto animate-in fade-in duration-200">
            {/* Error Alert */}
            {inventoryError && (
              <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-start gap-3 text-rose-400 text-sm">
                <svg className="w-5 h-5 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <div>
                  <span className="font-semibold block">Error Fetching Inventory</span>
                  <span>{inventoryError}</span>
                  <button onClick={fetchInventoryItems} className="underline block mt-2 text-rose-300 hover:text-white transition-colors">
                    Try Reconnecting
                  </button>
                </div>
              </div>
            )}

            {/* Quick Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-4">
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Total Items</span>
                <span className="text-2xl font-bold text-white mt-1">{inventoryDashboard.total_items}</span>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Low Stock</span>
                <span className="text-2xl font-bold text-amber-500 mt-1">{inventoryDashboard.low_stock_items}</span>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Out of Stock</span>
                <span className="text-2xl font-bold text-rose-500 mt-1">{inventoryDashboard.out_of_stock_items}</span>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Inventory Value</span>
                <span className="text-xl font-bold text-emerald-400 mt-1">${inventoryDashboard.total_value.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</span>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Stock In (Today)</span>
                <span className="text-2xl font-bold text-violet-400 mt-1">+{inventoryDashboard.today_stock_in}</span>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Stock Out (Today)</span>
                <span className="text-2xl font-bold text-zinc-400 mt-1">-{inventoryDashboard.today_stock_out}</span>
              </div>
            </div>

            {/* Toolbar */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-zinc-900 p-4 rounded-xl border border-zinc-800">
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="relative">
                  <svg className="w-4 h-4 text-zinc-500 absolute left-3 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  <input
                    type="text"
                    placeholder="Search Code, Name..."
                    value={inventorySearch}
                    onChange={(e) => setInventorySearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 rounded-lg bg-zinc-950 border border-zinc-850 text-xs text-zinc-200 focus:outline-none focus:border-violet-500 placeholder-zinc-650"
                  />
                </div>

                <select
                  value={inventoryCategoryFilter}
                  onChange={(e) => setInventoryCategoryFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-850 text-xs text-zinc-300 focus:outline-none focus:border-violet-500"
                >
                  <option value="">All Categories</option>
                  <option value="Fabric">Fabric</option>
                  <option value="Thread">Thread</option>
                  <option value="Buttons">Buttons</option>
                  <option value="Zippers">Zippers</option>
                  <option value="Labels">Labels</option>
                  <option value="Packing Bags">Packing Bags</option>
                  <option value="Cartons">Cartons</option>
                  <option value="Elastic">Elastic</option>
                  <option value="Spare Parts">Spare Parts</option>
                </select>

                <select
                  value={inventoryWarehouseFilter}
                  onChange={(e) => setInventoryWarehouseFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-850 text-xs text-zinc-300 focus:outline-none focus:border-violet-500"
                >
                  <option value="">All Warehouses</option>
                  <option value="Warehouse A">Warehouse A</option>
                  <option value="Warehouse B">Warehouse B</option>
                  <option value="Accessories Room">Accessories Room</option>
                  <option value="Main Floor spare rack">Main Floor spare rack</option>
                </select>

                <label className="flex items-center gap-2 cursor-pointer text-xs text-zinc-400 select-none">
                  <input
                    type="checkbox"
                    checked={inventoryLowStockFilter}
                    onChange={(e) => setInventoryLowStockFilter(e.target.checked)}
                    className="w-4 h-4 rounded bg-zinc-950 border-zinc-800 text-violet-600 focus:ring-violet-500 focus:ring-offset-zinc-950 cursor-pointer"
                  />
                  Low Stock Items Only
                </label>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => {
                    const csvContent = "data:text/csv;charset=utf-8," 
                      + ["Item Code,Name,Category,Warehouse,Stock,Min Stock,Unit,Cost Price,Value"].join(",") + "\n"
                      + inventoryList.map(item => [
                          `"${item.item_code}"`,
                          `"${item.item_name}"`,
                          `"${item.category_id}"`,
                          `"${item.warehouse_id || ''}"`,
                          item.current_stock,
                          item.minimum_stock,
                          `"${item.unit}"`,
                          item.cost_price,
                          (item.current_stock * item.cost_price).toFixed(2)
                        ].join(",")).join("\n");
                    const encodedUri = encodeURI(csvContent);
                    const link = document.createElement("a");
                    link.setAttribute("href", encodedUri);
                    link.setAttribute("download", "inventory_report.csv");
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                  }}
                  className="px-3.5 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-lg text-xs font-semibold text-zinc-300 transition-colors cursor-pointer"
                >
                  Export CSV
                </button>

                {userRole !== 'supervisor' && (
                  <button
                    onClick={() => {
                      setInventoryForm({
                        item_code: '',
                        item_name: '',
                        category_id: 'Fabric',
                        unit: 'meters',
                        minimum_stock: '100',
                        cost_price: '',
                        warehouse_id: 'Warehouse A',
                        supplier_id: '',
                        current_stock: '0'
                      })
                      setInventorySubmitError(null)
                      setIsAddItemOpen(true)
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-xs font-semibold text-white rounded-lg shadow-lg cursor-pointer transition-all active:scale-[0.98]"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                    New Item
                  </button>
                )}
              </div>
            </div>

            {/* Inventory Table */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs text-zinc-400">
                  <thead className="bg-zinc-950 text-[10px] font-bold uppercase tracking-wider text-zinc-500 border-b border-zinc-800">
                    <tr>
                      <th className="px-6 py-4">Item Code</th>
                      <th className="px-6 py-4">Item Name</th>
                      <th className="px-6 py-4">Category</th>
                      <th className="px-6 py-4">Warehouse</th>
                      <th className="px-6 py-4 text-center">Stock Levels</th>
                      <th className="px-6 py-4">Unit</th>
                      <th className="px-6 py-4 text-right">Cost Price</th>
                      <th className="px-6 py-4 text-right">Inventory Value</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-850 text-[13px]">
                    {inventoryLoading ? (
                      <tr>
                        <td colSpan={9} className="px-6 py-12 text-center text-zinc-500">
                          <span className="inline-block w-5 h-5 border-2 border-violet-500 border-t-transparent rounded-full animate-spin mr-3 align-middle"></span>
                          Loading inventory items...
                        </td>
                      </tr>
                    ) : inventoryList.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-6 py-12 text-center text-zinc-500">
                          No inventory items registered.
                        </td>
                      </tr>
                    ) : (
                      inventoryList.map((item) => {
                        const isLow = item.current_stock <= item.minimum_stock
                        const isOut = item.current_stock === 0
                        return (
                          <tr key={item.id} className="hover:bg-zinc-850/20 transition-colors">
                            <td className="px-6 py-4 font-mono font-bold text-zinc-300">{item.item_code}</td>
                            <td className="px-6 py-4 text-white font-medium">{item.item_name}</td>
                            <td className="px-6 py-4">
                              <span className="px-2 py-0.5 rounded bg-zinc-800 border border-zinc-700 text-zinc-300 text-[11px] font-medium">
                                {item.category_id}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-zinc-400">{item.warehouse_id || '-'}</td>
                            <td className="px-6 py-4">
                              <div className="flex flex-col items-center gap-1">
                                <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold font-mono border ${
                                  isOut 
                                    ? 'bg-rose-500/10 text-rose-500 border-rose-500/20' 
                                    : isLow 
                                    ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' 
                                    : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                                }`}>
                                  {item.current_stock}
                                </span>
                                <span className="text-[10px] text-zinc-500">Min: {item.minimum_stock}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-zinc-400 font-medium">{item.unit}</td>
                            <td className="px-6 py-4 text-right text-zinc-300 font-mono font-medium">${item.cost_price.toFixed(2)}</td>
                            <td className="px-6 py-4 text-right text-emerald-400 font-mono font-bold">
                              ${(item.current_stock * item.cost_price).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => {
                                    setSelectedItemId(item.id)
                                    setSelectedItemCode(item.item_code)
                                    setSelectedItemName(item.item_name)
                                    fetchInventoryHistory(item.id)
                                    setIsHistoryOpen(true)
                                  }}
                                  className="p-1 text-zinc-450 hover:text-white hover:bg-zinc-800 rounded-lg cursor-pointer transition-colors"
                                  title="View History Log"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                </button>
                                
                                {userRole !== 'supervisor' && (
                                  <>
                                    <button
                                      onClick={() => {
                                        setSelectedItemId(item.id)
                                        setSelectedItemCode(item.item_code)
                                        setSelectedItemName(item.item_name)
                                        setTransactionForm({
                                          transaction_type: 'IN',
                                          quantity: '',
                                          reference_type: 'Purchase',
                                          reference_id: '',
                                          remarks: ''
                                        })
                                        setInventorySubmitError(null)
                                        setIsStockTransactionOpen(true)
                                      }}
                                      className="px-2 py-1 bg-violet-600/15 border border-violet-500/20 text-violet-400 hover:bg-violet-600 hover:text-white text-xs font-semibold rounded-lg cursor-pointer transition-all"
                                      title="Stock Adjustment / Movement"
                                    >
                                      Stock Move
                                    </button>
                                    <button
                                      onClick={() => {
                                        setSelectedItemId(item.id)
                                        setInventoryForm({
                                          item_code: item.item_code,
                                          item_name: item.item_name,
                                          category_id: item.category_id,
                                          unit: item.unit,
                                          minimum_stock: item.minimum_stock.toString(),
                                          cost_price: item.cost_price.toString(),
                                          warehouse_id: item.warehouse_id || '',
                                          supplier_id: item.supplier_id || '',
                                          current_stock: item.current_stock.toString()
                                        })
                                        setInventorySubmitError(null)
                                        setIsEditItemOpen(true)
                                      }}
                                      className="p-1 text-zinc-450 hover:text-white hover:bg-zinc-800 rounded-lg cursor-pointer transition-colors"
                                      title="Edit Details"
                                    >
                                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                                    </button>
                                    <button
                                      onClick={() => handleInventoryDelete(item.id)}
                                      className="p-1 text-zinc-550 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg cursor-pointer transition-colors"
                                      title="Soft Delete Item"
                                    >
                                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                    </button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        )
                      })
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
                      name="department_id"
                      value={formData.department_id}
                      onChange={(e) => {
                        const deptId = e.target.value;
                        const selectedDeptObj = departmentsList.find(d => d.department_id.toString() === deptId);
                        setFormData(prev => ({
                          ...prev,
                          department_id: deptId,
                          department: selectedDeptObj ? selectedDeptObj.department_name : '',
                          designation_id: '',
                          designation: ''
                        }));
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                      required
                    >
                      <option value="" disabled>-- Select Department --</option>
                      {departmentsList.map(d => (
                        <option key={d.department_id} value={d.department_id}>
                          {d.department_name} ({d.department_code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Designation *</label>
                    <select
                      name="designation_id"
                      value={formData.designation_id}
                      onChange={(e) => {
                        const desigId = e.target.value;
                        const selectedDesigObj = designationsList.find(d => d.designation_id.toString() === desigId);
                        setFormData(prev => ({
                          ...prev,
                          designation_id: desigId,
                          designation: selectedDesigObj ? selectedDesigObj.designation_name : '',
                          salary: selectedDesigObj ? parseFloat(selectedDesigObj.basic_salary).toString() : prev.salary
                        }));
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                      required
                      disabled={!formData.department_id}
                    >
                      <option value="" disabled>-- Select Designation --</option>
                      {designationsList
                        .filter(d => d.department_id.toString() === formData.department_id && d.is_active)
                        .map(d => (
                          <option key={d.designation_id} value={d.designation_id}>
                            {d.designation_name} (${parseFloat(d.basic_salary).toFixed(2)})
                          </option>
                        ))}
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
                      name="department_id"
                      value={formData.department_id}
                      onChange={(e) => {
                        const deptId = e.target.value;
                        const selectedDeptObj = departmentsList.find(d => d.department_id.toString() === deptId);
                        setFormData(prev => ({
                          ...prev,
                          department_id: deptId,
                          department: selectedDeptObj ? selectedDeptObj.department_name : '',
                          designation_id: '',
                          designation: ''
                        }));
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                      required
                    >
                      <option value="" disabled>-- Select Department --</option>
                      {departmentsList.map(d => (
                        <option key={d.department_id} value={d.department_id}>
                          {d.department_name} ({d.department_code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Designation *</label>
                    <select
                      name="designation_id"
                      value={formData.designation_id}
                      onChange={(e) => {
                        const desigId = e.target.value;
                        const selectedDesigObj = designationsList.find(d => d.designation_id.toString() === desigId);
                        setFormData(prev => ({
                          ...prev,
                          designation_id: desigId,
                          designation: selectedDesigObj ? selectedDesigObj.designation_name : '',
                          salary: selectedDesigObj ? parseFloat(selectedDesigObj.basic_salary).toString() : prev.salary
                        }));
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                      required
                      disabled={!formData.department_id}
                    >
                      <option value="" disabled>-- Select Designation --</option>
                      {designationsList
                        .filter(d => d.department_id.toString() === formData.department_id && d.is_active)
                        .map(d => (
                          <option key={d.designation_id} value={d.designation_id}>
                            {d.designation_name} (${parseFloat(d.basic_salary).toFixed(2)})
                          </option>
                        ))}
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

      {/* Add / Edit Attendance Modal */}
      {(isAddAttendanceOpen || isEditAttendanceOpen) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <h2 className="text-lg font-bold text-white m-0">
                {isEditAttendanceOpen ? 'Edit Attendance Record' : 'Log Daily Attendance'}
              </h2>
              <button
                onClick={() => {
                  setIsAddAttendanceOpen(false)
                  setIsEditAttendanceOpen(false)
                }}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleAttendanceSubmit}>
              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                {attendanceSubmitError && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-lg font-medium">
                    {attendanceSubmitError}
                  </div>
                )}
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Select Worker *</label>
                    <select
                      value={attendanceForm.worker_id}
                      onChange={(e) => setAttendanceForm({ ...attendanceForm, worker_id: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                      disabled={isEditAttendanceOpen}
                      required
                    >
                      <option value="" disabled>-- Select a Worker --</option>
                      {workers.map(w => (
                        <option key={w.worker_id} value={w.worker_id}>
                          {w.first_name} {w.last_name} ({w.employee_no})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Date *</label>
                    <input
                      type="date"
                      value={attendanceForm.date}
                      onChange={(e) => setAttendanceForm({ ...attendanceForm, date: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                      disabled={isEditAttendanceOpen}
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Check In Time</label>
                    <input
                      type="time"
                      value={attendanceForm.check_in}
                      onChange={(e) => setAttendanceForm({ ...attendanceForm, check_in: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Check Out Time</label>
                    <input
                      type="time"
                      value={attendanceForm.check_out}
                      onChange={(e) => setAttendanceForm({ ...attendanceForm, check_out: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Status *</label>
                    <select
                      value={attendanceForm.status}
                      onChange={(e) => setAttendanceForm({ ...attendanceForm, status: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                      required
                    >
                      <option value="present">Present</option>
                      <option value="absent">Absent</option>
                      <option value="late">Late</option>
                      <option value="half-day">Half Day</option>
                      <option value="leave">Leave</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Overtime Hours</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="12"
                      value={attendanceForm.overtime_hours}
                      onChange={(e) => setAttendanceForm({ ...attendanceForm, overtime_hours: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Note / Remarks</label>
                  <textarea
                    value={attendanceForm.note}
                    onChange={(e) => setAttendanceForm({ ...attendanceForm, note: e.target.value })}
                    placeholder="Enter any attendance notes or leave reasons..."
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    rows={2}
                  />
                </div>
              </div>

              <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddAttendanceOpen(false)
                    setIsEditAttendanceOpen(false)
                  }}
                  className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={attendanceSubmitting}
                  className="px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-sm text-white rounded-xl shadow-lg cursor-pointer transition-all active:scale-[0.98]"
                >
                  {attendanceSubmitting ? 'Saving...' : 'Save Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Attendance Modal */}
      {isDeleteAttendanceOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="p-6 space-y-4">
              <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/10 flex items-center justify-center mx-auto">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              </div>
              <div className="text-center space-y-2">
                <h2 className="text-lg font-bold text-white m-0">Confirm Deletion</h2>
                <p className="text-sm text-zinc-400">
                  Are you sure you want to delete this attendance record? This action cannot be undone.
                </p>
              </div>
            </div>
            
            <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
              <button
                onClick={() => setIsDeleteAttendanceOpen(false)}
                className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleAttendanceDelete}
                disabled={attendanceSubmitting}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-500 active:bg-rose-700 font-semibold text-sm text-white rounded-xl shadow-lg cursor-pointer transition-colors"
              >
                {attendanceSubmitting ? 'Deleting...' : 'Delete Record'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Department Modal */}
      {(isAddDepartmentOpen || isEditDepartmentOpen) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <h2 className="text-lg font-bold text-white m-0">
                {isEditDepartmentOpen ? 'Edit Department Details' : 'Add New Department'}
              </h2>
              <button
                onClick={() => {
                  setIsAddDepartmentOpen(false)
                  setIsEditDepartmentOpen(false)
                }}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleDepartmentSubmit}>
              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                {departmentSubmitError && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-lg font-medium">
                    {departmentSubmitError}
                  </div>
                )}
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Department Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Sewing"
                      value={departmentForm.department_name}
                      onChange={(e) => setDepartmentForm({ ...departmentForm, department_name: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Department Code *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. SEW001"
                      value={departmentForm.department_code}
                      onChange={(e) => setDepartmentForm({ ...departmentForm, department_code: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Manager Name</label>
                    <input
                      type="text"
                      placeholder="e.g. John Doe"
                      value={departmentForm.manager_name}
                      onChange={(e) => setDepartmentForm({ ...departmentForm, manager_name: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Location / Floor</label>
                    <input
                      type="text"
                      placeholder="e.g. Floor 2, Block A"
                      value={departmentForm.location}
                      onChange={(e) => setDepartmentForm({ ...departmentForm, location: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Status *</label>
                    <select
                      value={departmentForm.is_active ? 'active' : 'inactive'}
                      onChange={(e) => setDepartmentForm({ ...departmentForm, is_active: e.target.value === 'active' })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                      required
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Description</label>
                  <textarea
                    value={departmentForm.description}
                    onChange={(e) => setDepartmentForm({ ...departmentForm, description: e.target.value })}
                    placeholder="Enter department scope, responsibilities or floor plan details..."
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    rows={3}
                  />
                </div>
              </div>

              <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddDepartmentOpen(false)
                    setIsEditDepartmentOpen(false)
                  }}
                  className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={departmentSubmitting}
                  className="px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-sm text-white rounded-xl shadow-lg cursor-pointer transition-all active:scale-[0.98]"
                >
                  {departmentSubmitting ? 'Saving...' : 'Save Department'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Department Modal */}
      {isDeleteDepartmentOpen && (() => {
        const selectedDeptObj = departmentsList.find(d => d.department_id === selectedDepartmentId)
        const hasWorkers = selectedDeptObj ? selectedDeptObj.worker_count > 0 : false
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
              <div className="p-6 space-y-4">
                <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/10 flex items-center justify-center mx-auto">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                </div>
                <div className="text-center space-y-2">
                  <h2 className="text-lg font-bold text-white m-0">Confirm Deletion</h2>
                  <p className="text-sm text-zinc-400">
                    Are you sure you want to delete the department <strong>{selectedDeptObj?.department_name}</strong>?
                  </p>
                  
                  {hasWorkers && (
                    <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-xl font-semibold text-left space-y-1 mt-2">
                      <span className="block font-bold">⚠️ Blocked by Constraints</span>
                      <span>Cannot delete a department while workers belong to it. Please reassign or delete the {selectedDeptObj?.worker_count} worker(s) assigned to this department first.</span>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
                <button
                  onClick={() => setIsDeleteDepartmentOpen(false)}
                  className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDepartmentDelete}
                  disabled={departmentSubmitting || hasWorkers}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-500 disabled:bg-zinc-850 disabled:text-zinc-600 disabled:border-zinc-800 disabled:cursor-not-allowed active:bg-rose-700 font-semibold text-sm text-white rounded-xl shadow-lg transition-all"
                >
                  {departmentSubmitting ? 'Deleting...' : 'Delete Department'}
                </button>
              </div>
            </div>
          </div>
        )
      })()}

      {/* Add / Edit Designation Modal */}
      {(isAddDesignationOpen || isEditDesignationOpen) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <h2 className="text-lg font-bold text-white m-0">
                {isEditDesignationOpen ? 'Edit Designation Details' : 'Add New Designation'}
              </h2>
              <button
                onClick={() => {
                  setIsAddDesignationOpen(false)
                  setIsEditDesignationOpen(false)
                }}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleDesignationSubmit}>
              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                {designationSubmitError && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-lg font-medium">
                    {designationSubmitError}
                  </div>
                )}
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Designation Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Machine Operator"
                      value={designationForm.designation_name}
                      onChange={(e) => setDesignationForm({ ...designationForm, designation_name: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Designation Code *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. OP001"
                      value={designationForm.designation_code}
                      onChange={(e) => setDesignationForm({ ...designationForm, designation_code: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Department *</label>
                    <select
                      value={designationForm.department_id}
                      onChange={(e) => setDesignationForm({ ...designationForm, department_id: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                      required
                    >
                      <option value="" disabled>-- Select Department --</option>
                      {departmentsList.map(dept => (
                        <option key={dept.department_id} value={dept.department_id}>
                          {dept.department_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Basic Monthly Salary (USD) *</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      placeholder="e.g. 400.00"
                      value={designationForm.basic_salary}
                      onChange={(e) => setDesignationForm({ ...designationForm, basic_salary: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Overtime Hourly Rate (USD) *</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      placeholder="e.g. 2.50"
                      value={designationForm.overtime_rate}
                      onChange={(e) => setDesignationForm({ ...designationForm, overtime_rate: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Status *</label>
                    <select
                      value={designationForm.is_active ? 'active' : 'inactive'}
                      onChange={(e) => setDesignationForm({ ...designationForm, is_active: e.target.value === 'active' })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                      required
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Description</label>
                  <textarea
                    value={designationForm.description}
                    onChange={(e) => setDesignationForm({ ...designationForm, description: e.target.value })}
                    placeholder="Enter job roles, responsibilities or skills required..."
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    rows={3}
                  />
                </div>
              </div>

              <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddDesignationOpen(false)
                    setIsEditDesignationOpen(false)
                  }}
                  className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={designationSubmitting}
                  className="px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-sm text-white rounded-xl shadow-lg cursor-pointer transition-all active:scale-[0.98]"
                >
                  {designationSubmitting ? 'Saving...' : 'Save Designation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Designation Modal */}
      {isDeleteDesignationOpen && (() => {
        const selectedDesigObj = designationsList.find(d => d.designation_id === selectedDesignationId)
        const hasWorkers = selectedDesigObj ? selectedDesigObj.worker_count > 0 : false
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
              <div className="p-6 space-y-4">
                <div className="w-12 h-12 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/10 flex items-center justify-center mx-auto">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                </div>
                <div className="text-center space-y-2">
                  <h2 className="text-lg font-bold text-white m-0">Confirm Deletion</h2>
                  <p className="text-sm text-zinc-400">
                    Are you sure you want to delete the designation <strong>{selectedDesigObj?.designation_name}</strong>?
                  </p>
                  
                  {hasWorkers && (
                    <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-xl font-semibold text-left space-y-1 mt-2">
                      <span className="block font-bold">⚠️ Blocked by Constraints</span>
                      <span>Cannot delete a designation while workers belong to it. Please reassign or delete the {selectedDesigObj?.worker_count} worker(s) assigned to this designation first.</span>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
                <button
                  onClick={() => setIsDeleteDesignationOpen(false)}
                  className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDesignationDelete}
                  disabled={designationSubmitting || hasWorkers}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-500 disabled:bg-zinc-850 disabled:text-zinc-600 disabled:border-zinc-800 disabled:cursor-not-allowed active:bg-rose-700 font-semibold text-sm text-white rounded-xl shadow-lg transition-all"
                >
                  {designationSubmitting ? 'Deleting...' : 'Delete Designation'}
                </button>
              </div>
            </div>
          </div>
        )
      })()}

      {/* Apply Leave Modal */}
      {isApplyLeaveOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <h2 className="text-lg font-bold text-white m-0">Apply for Leave</h2>
              <button
                onClick={() => setIsApplyLeaveOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleLeaveApply}>
              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                {leaveSubmitError && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-lg font-medium">
                    {leaveSubmitError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {userRole !== 'worker' && (
                    <div>
                      <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Select Employee *</label>
                      <select
                        value={leaveForm.worker_id}
                        onChange={(e) => setLeaveForm({ ...leaveForm, worker_id: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                        required
                      >
                        <option value="" disabled>-- Select Employee --</option>
                        {workers.map(w => (
                          <option key={w.worker_id} value={w.worker_id}>
                            {w.first_name} {w.last_name} ({w.employee_no})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Leave Type *</label>
                    <select
                      value={leaveForm.leave_type}
                      onChange={(e) => setLeaveForm({ ...leaveForm, leave_type: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                      required
                    >
                      <option value="Annual Leave">Annual Leave</option>
                      <option value="Medical Leave">Medical Leave</option>
                      <option value="Casual Leave">Casual Leave</option>
                      <option value="Maternity Leave">Maternity Leave</option>
                      <option value="Emergency Leave">Emergency Leave</option>
                      <option value="No Pay Leave">No Pay Leave</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Start Date *</label>
                    <input
                      type="date"
                      value={leaveForm.start_date}
                      onChange={(e) => setLeaveForm({ ...leaveForm, start_date: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">End Date *</label>
                    <input
                      type="date"
                      value={leaveForm.end_date}
                      onChange={(e) => setLeaveForm({ ...leaveForm, end_date: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                      required
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Attachment URL (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. medical-certificate-url"
                      value={leaveForm.attachment}
                      onChange={(e) => setLeaveForm({ ...leaveForm, attachment: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Reason / Remarks *</label>
                  <textarea
                    required
                    value={leaveForm.reason}
                    onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                    placeholder="Provide a brief explanation for the leave request..."
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    rows={3}
                  />
                </div>
              </div>

              <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
                <button
                  type="button"
                  onClick={() => setIsApplyLeaveOpen(false)}
                  className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={leaveSubmitting}
                  className="px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-sm text-white rounded-xl shadow-lg cursor-pointer transition-all active:scale-[0.98]"
                >
                  {leaveSubmitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Inventory Item Modal */}
      {(isAddItemOpen || isEditItemOpen) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <h2 className="text-lg font-bold text-white m-0">
                {isEditItemOpen ? 'Edit Inventory Item Details' : 'Add New Inventory Item'}
              </h2>
              <button
                onClick={() => {
                  setIsAddItemOpen(false)
                  setIsEditItemOpen(false)
                }}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleInventorySubmit}>
              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                {inventorySubmitError && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-lg font-medium">
                    {inventorySubmitError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Item Code *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. FAB001"
                      disabled={isEditItemOpen}
                      value={inventoryForm.item_code}
                      onChange={(e) => setInventoryForm({ ...inventoryForm, item_code: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500 disabled:bg-zinc-900 disabled:text-zinc-550"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Item Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Cotton Blue fabric"
                      value={inventoryForm.item_name}
                      onChange={(e) => setInventoryForm({ ...inventoryForm, item_name: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Category *</label>
                    <select
                      value={inventoryForm.category_id}
                      onChange={(e) => setInventoryForm({ ...inventoryForm, category_id: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                      required
                    >
                      <option value="Fabric">Fabric</option>
                      <option value="Thread">Thread</option>
                      <option value="Buttons">Buttons</option>
                      <option value="Zippers">Zippers</option>
                      <option value="Labels">Labels</option>
                      <option value="Packing Bags">Packing Bags</option>
                      <option value="Cartons">Cartons</option>
                      <option value="Elastic">Elastic</option>
                      <option value="Spare Parts">Spare Parts</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Unit *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. meters, pieces, kg"
                      value={inventoryForm.unit}
                      onChange={(e) => setInventoryForm({ ...inventoryForm, unit: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Minimum Stock Level *</label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={inventoryForm.minimum_stock}
                      onChange={(e) => setInventoryForm({ ...inventoryForm, minimum_stock: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Cost Price (USD) *</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      placeholder="e.g. 2.45"
                      value={inventoryForm.cost_price}
                      onChange={(e) => setInventoryForm({ ...inventoryForm, cost_price: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Warehouse Location</label>
                    <select
                      value={inventoryForm.warehouse_id}
                      onChange={(e) => setInventoryForm({ ...inventoryForm, warehouse_id: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    >
                      <option value="" disabled>-- Select Warehouse --</option>
                      <option value="Warehouse A">Warehouse A</option>
                      <option value="Warehouse B">Warehouse B</option>
                      <option value="Accessories Room">Accessories Room</option>
                      <option value="Main Floor spare rack">Main Floor spare rack</option>
                    </select>
                  </div>

                  {isAddItemOpen && (
                    <div>
                      <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Initial Stock Level</label>
                      <input
                        type="number"
                        min="0"
                        value={inventoryForm.current_stock}
                        onChange={(e) => setInventoryForm({ ...inventoryForm, current_stock: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddItemOpen(false)
                    setIsEditItemOpen(false)
                  }}
                  className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inventorySubmitting}
                  className="px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-sm text-white rounded-xl shadow-lg cursor-pointer transition-all active:scale-[0.98]"
                >
                  {inventorySubmitting ? 'Saving...' : 'Save Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock Transaction (Stock Move) Modal */}
      {isStockTransactionOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <div className="flex flex-col">
                <h2 className="text-lg font-bold text-white m-0">Log Stock Movement</h2>
                <span className="text-[11px] text-zinc-400 mt-0.5">{selectedItemCode} • {selectedItemName}</span>
              </div>
              <button
                onClick={() => setIsStockTransactionOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleTransactionSubmit}>
              <div className="p-6 space-y-4">
                {inventorySubmitError && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-lg font-medium">
                    {inventorySubmitError}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Transaction Type *</label>
                    <select
                      value={transactionForm.transaction_type}
                      onChange={(e) => setTransactionForm({ ...transactionForm, transaction_type: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                      required
                    >
                      <option value="IN">Stock In (Receive Materials)</option>
                      <option value="OUT">Stock Out (Production Use)</option>
                      <option value="ADJUSTMENT">Stock Adjustment (Audit Correction)</option>
                      <option value="RETURN">Stock Return (Returned Materials)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">
                      Quantity {transactionForm.transaction_type === 'ADJUSTMENT' && '(Negative for reductions)'} *
                    </label>
                    <input
                      type="number"
                      required
                      placeholder="e.g. 500"
                      value={transactionForm.quantity}
                      onChange={(e) => setTransactionForm({ ...transactionForm, quantity: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Ref Type (Optional)</label>
                      <select
                        value={transactionForm.reference_type}
                        onChange={(e) => setTransactionForm({ ...transactionForm, reference_type: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                      >
                        <option value="Purchase">Purchase Order</option>
                        <option value="Production">Production Batch</option>
                        <option value="Damage">Damage Report</option>
                        <option value="Returned">Vendor Return</option>
                        <option value="Audit">Physical Count Audit</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Ref ID (Optional)</label>
                      <input
                        type="text"
                        placeholder="e.g. PO-9923"
                        value={transactionForm.reference_id}
                        onChange={(e) => setTransactionForm({ ...transactionForm, reference_id: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Movement Remarks / Notes</label>
                    <textarea
                      value={transactionForm.remarks}
                      onChange={(e) => setTransactionForm({ ...transactionForm, remarks: e.target.value })}
                      placeholder="Provide reasoning (e.g. Damaged during cutting or PO shipment arrived)..."
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                      rows={2}
                    />
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
                <button
                  type="button"
                  onClick={() => setIsStockTransactionOpen(false)}
                  className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inventorySubmitting}
                  className="px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-sm text-white rounded-xl shadow-lg cursor-pointer transition-all active:scale-[0.98]"
                >
                  {inventorySubmitting ? 'Logging...' : 'Post Movement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inventory Transaction History Log Modal */}
      {isHistoryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <div className="flex flex-col">
                <h2 className="text-lg font-bold text-white m-0">Stock Audit Trails & History Log</h2>
                <span className="text-[11px] text-zinc-400 mt-0.5">{selectedItemCode} • {selectedItemName}</span>
              </div>
              <button
                onClick={() => setIsHistoryOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
              <div className="bg-zinc-950 border border-zinc-850 rounded-xl overflow-hidden">
                <table className="w-full border-collapse text-left text-xs text-zinc-450">
                  <thead className="bg-zinc-900 text-[10px] font-bold uppercase tracking-wider text-zinc-500 border-b border-zinc-800">
                    <tr>
                      <th className="px-4 py-3">Timestamp</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3 text-center">Quantity</th>
                      <th className="px-4 py-3">Reference Info</th>
                      <th className="px-4 py-3">Authorized By</th>
                      <th className="px-4 py-3">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-850 text-zinc-300">
                    {historyList.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-zinc-500">
                          No stock movements logged for this item yet.
                        </td>
                      </tr>
                    ) : (
                      historyList.map((log) => {
                        const isPlus = ["IN", "RETURN"].includes(log.transaction_type)
                        const isMinus = log.transaction_type === "OUT"
                        return (
                          <tr key={log.id} className="hover:bg-zinc-850/10">
                            <td className="px-4 py-3 font-mono text-[11px] text-zinc-450">
                              {new Date(log.created_at).toLocaleString()}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-semibold capitalize ${
                                log.transaction_type === 'IN'
                                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                  : log.transaction_type === 'OUT'
                                  ? 'bg-zinc-800 text-zinc-400 border border-zinc-700'
                                  : log.transaction_type === 'RETURN'
                                  ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                                  : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              }`}>
                                {log.transaction_type}
                              </span>
                            </td>
                            <td className={`px-4 py-3 text-center font-bold font-mono ${
                              log.transaction_type === 'ADJUSTMENT' && log.quantity < 0 
                                ? 'text-rose-400'
                                : isMinus 
                                ? 'text-rose-450' 
                                : isPlus 
                                ? 'text-emerald-450' 
                                : 'text-amber-450'
                            }`}>
                              {isPlus ? '+' : ''}{log.quantity}
                            </td>
                            <td className="px-4 py-3 font-medium text-zinc-400">
                              {log.reference_type ? `${log.reference_type} [${log.reference_id || ''}]` : '-'}
                            </td>
                            <td className="px-4 py-3 text-zinc-450 truncate max-w-[150px]" title={log.creator?.email}>
                              {log.creator?.email || 'System'}
                            </td>
                            <td className="px-4 py-3 text-zinc-400 max-w-[200px] truncate" title={log.remarks}>
                              {log.remarks || '-'}
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end bg-zinc-900/30">
              <button
                onClick={() => setIsHistoryOpen(false)}
                className="px-5 py-2 bg-zinc-800 hover:bg-zinc-700 font-semibold text-sm text-zinc-200 rounded-xl cursor-pointer"
              >
                Close Logs
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
