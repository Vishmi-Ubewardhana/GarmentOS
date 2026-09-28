import { useState, useEffect, type ReactNode } from 'react'
import axios from 'axios'
import { ProductivityPrediction } from './pages/ProductivityPrediction'
import { AnalyticsDashboard } from './pages/AnalyticsDashboard'

const API_BASE_URL = `${import.meta.env.VITE_API_URL}/workers`
const AUTH_URL = `${import.meta.env.VITE_API_URL}/auth/login`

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
  department_id?: number
  department: string
  designation_id?: number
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

const renderInlineMarkdown = (value: string): ReactNode[] => {
  return value.split('**').map((part, index) => (
    index % 2 === 1 ? <strong key={index} className="font-semibold text-white">{part}</strong> : part
  ))
}

const renderAgentMessage = (text: string) => {
  const lines = text.split('\n')
  const elements: ReactNode[] = []
  let index = 0

  while (index < lines.length) {
    const line = lines[index].trim()

    if (!line) {
      index += 1
      continue
    }

    if (line.startsWith('|') && index + 1 < lines.length && lines[index + 1].trim().startsWith('|')) {
      const tableRows: string[][] = []
      while (index < lines.length && lines[index].trim().startsWith('|')) {
        const cells = lines[index].trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim())
        if (!cells.every((cell) => /^:?-{3,}:?$/.test(cell))) tableRows.push(cells)
        index += 1
      }
      const headers = tableRows.shift() || []
      elements.push(
        <div key={`table-${index}`} className="my-3 overflow-x-auto rounded-lg border border-zinc-800">
          <table className="w-full min-w-[520px] text-left text-[11px]">
            <thead className="bg-zinc-900 text-zinc-400">
              <tr>{headers.map((header, cellIndex) => <th key={cellIndex} className="px-2.5 py-2 font-semibold">{renderInlineMarkdown(header)}</th>)}</tr>
            </thead>
            <tbody>{tableRows.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-t border-zinc-800/80 text-zinc-300">
                {headers.map((_, cellIndex) => <td key={cellIndex} className="px-2.5 py-2 align-top">{renderInlineMarkdown(row[cellIndex] || '')}</td>)}
              </tr>
            ))}</tbody>
          </table>
        </div>
      )
      continue
    }

    if (line.startsWith('### ')) {
      elements.push(<h3 key={index} className="mt-3 text-sm font-bold text-white">{renderInlineMarkdown(line.slice(4))}</h3>)
    } else if (line.startsWith('- ') || /^\d+\. /.test(line)) {
      const content = line.replace(/^(- |\d+\. )/, '')
      elements.push(<li key={index} className="ml-4 list-disc text-zinc-300">{renderInlineMarkdown(content)}</li>)
    } else if (line === '---') {
      elements.push(<hr key={index} className="my-3 border-zinc-800" />)
    } else {
      elements.push(<p key={index} className="my-1.5 leading-relaxed">{renderInlineMarkdown(line)}</p>)
    }
    index += 1
  }

  return elements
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
  const [activeTab, setActiveTab] = useState<
    'dashboard' |
    'workers' |
    'attendance' |
    'departments' |
    'designations' |
    'leaves' |
    'payroll' |
    'inventory' |
    'suppliers' |
    'purchases' |
    'production' |
    'lines' |
    'defects' |
    'machines' |
    'reports' |
    'diagnostics-analytics' |
    'ml-productivity' |
    'ml-demand' |
    'ml-defect' |
    'ml-attendance'
  >('dashboard')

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
  const [_isCancelLeaveOpen, _setIsCancelLeaveOpen] = useState(false)
  
  // Leave active form states
  const [leaveForm, setLeaveForm] = useState({
    worker_id: '',
    leave_type: 'Annual Leave',
    start_date: new Date().toISOString().split('T')[0],
    end_date: new Date().toISOString().split('T')[0],
    reason: '',
    attachment: '',
    request_source: 'Email'
  })
  const [_selectedLeaveId, _setSelectedLeaveId] = useState<number | null>(null)
  const [leaveSubmitting, setLeaveSubmitting] = useState(false)
  const [leaveSubmitError, setLeaveSubmitError] = useState<string | null>(null)

  // Manager dashboard leave stats
  const [todayOnLeaveCount, setTodayOnLeaveCount] = useState(0)
  const [pendingLeaveCount, setPendingLeaveCount] = useState(0)
  const [approvedThisMonth, setApprovedThisMonth] = useState(0)
  const [rejectedThisMonth, setRejectedThisMonth] = useState(0)
  const [leaveStatsDept, setLeaveStatsDept] = useState<any[]>([])

  // Payroll states
  const [payrollList, setPayrollList] = useState<any[]>([])
  const [payrollLoading, setPayrollLoading] = useState(false)
  const [payrollError, setPayrollError] = useState<string | null>(null)
  const [isAddPayrollOpen, setIsAddPayrollOpen] = useState(false)
  const [payrollForm, setPayrollForm] = useState({
    worker_id: '',
    month: new Date().toISOString().substring(0, 7),
    basic: '',
    incentive: '0.00',
    overtime_pay: '0.00',
    status: 'draft'
  })
  const [payrollSubmitting, setPayrollSubmitting] = useState(false)
  const [payrollSubmitError, setPayrollSubmitError] = useState<string | null>(null)
  const [payrollMonthFilter, setPayrollMonthFilter] = useState('')
  const [payrollStatusFilter, setPayrollStatusFilter] = useState('')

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

  // Supplier states
  const [suppliersList, setSuppliersList] = useState<any[]>([])
  const [suppliersLoading, setSuppliersLoading] = useState(false)
  const [_suppliersError, setSuppliersError] = useState<string | null>(null)
  const [suppliersSearch, setSuppliersSearch] = useState('')
  const [suppliersStatusFilter, setSuppliersStatusFilter] = useState('')
  const [suppliersCountryFilter, setSuppliersCountryFilter] = useState('')
  const [selectedSupplierId, setSelectedSupplierId] = useState<string | null>(null)
  const [selectedSupplier, setSelectedSupplier] = useState<any | null>(null)
  const [isAddSupplierOpen, setIsAddSupplierOpen] = useState(false)
  const [isEditSupplierOpen, setIsEditSupplierOpen] = useState(false)
  const [isRateSupplierOpen, setIsRateSupplierOpen] = useState(false)
  const [isSupplierProfileOpen, setIsSupplierProfileOpen] = useState(false)
  const [supplierSubmitting, setSupplierSubmitting] = useState(false)
  const [supplierSubmitError, setSupplierSubmitError] = useState<string | null>(null)

  const [supplierForm, setSupplierForm] = useState({
    supplier_code: '',
    company_name: '',
    contact_person: '',
    phone: '',
    telephone: '',
    email: '',
    address: '',
    city: '',
    country: '',
    tax_number: '',
    payment_terms: '30 Days',
    currency: 'USD',
    notes: ''
  })

  const [ratingForm, setRatingForm] = useState({
    rating_quality: 5,
    rating_speed: 5,
    rating_communication: 5,
    rating_pricing: 5,
    rating_packaging: 5
  })

  // Purchase states
  const [purchaseOrdersList, setPurchaseOrdersList] = useState<any[]>([])
  const [purchaseOrdersLoading, setPurchaseOrdersLoading] = useState(false)
  const [_purchaseOrdersError, setPurchaseOrdersError] = useState<string | null>(null)
  const [purchaseSearch, setPurchaseSearch] = useState('')
  const [purchaseStatusFilter, setPurchaseStatusFilter] = useState('')
  const [selectedPOId, setSelectedPOId] = useState<string | null>(null)
  const [selectedPO, setSelectedPO] = useState<any | null>(null)
  const [isAddPOOpen, setIsAddPOOpen] = useState(false)
  const [isViewPODetailsOpen, setIsViewPODetailsOpen] = useState(false)
  const [isLogReceiptOpen, setIsLogReceiptOpen] = useState(false)
  const [isLogPaymentOpen, setIsLogPaymentOpen] = useState(false)
  const [purchaseSubmitting, setPurchaseSubmitting] = useState(false)
  const [purchaseSubmitError, setPurchaseSubmitError] = useState<string | null>(null)

  // Purchase Dashboard Stats
  const [purchaseDashboard, setPurchaseDashboard] = useState<any>({
    pending_orders: 0,
    completed_orders: 0,
    cancelled_orders: 0,
    today_purchases: 0.0,
    monthly_purchases: 0.0,
    top_suppliers: []
  })

  const [poForm, setPoForm] = useState<{
    supplier_id: string;
    expected_date: string;
    remarks: string;
    items: Array<{ inventory_item_id: number; quantity: string; unit_price: string; discount: string }>;
  }>({
    supplier_id: '',
    expected_date: new Date().toISOString().split('T')[0],
    remarks: '',
    items: [{ inventory_item_id: 0, quantity: '', unit_price: '', discount: '0' }]
  })

  const [receiptForm, setReceiptForm] = useState<{
    remarks: string;
    items: { [itemId: string]: string };
  }>({
    remarks: '',
    items: {}
  })

  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    payment_method: 'Bank Transfer',
    transaction_reference: '',
    status: 'Completed'
  })

  // --- ERP Dashboard, Reports, and Notifications States ---
  const [managerDashboardData, setManagerDashboardData] = useState<any>({
    kpis: { total_workers: 1245, present_today: 1180, attendance_rate: 94.8, low_stock_count: 18, production_efficiency: 92.0 },
    charts: { production_trend: [], department_attendance: [], defect_distribution: [], monthly_orders: [] },
    incidents: []
  })

  // --- SaaS Overhaul Navigation & UI States ---
  const [activeAccordionGroup, setActiveAccordionGroup] = useState<string | null>('operations')
  const [hrOpen, setHrOpen] = useState(true)
  const [prodOpen, setProdOpen] = useState(true)
  const [invOpen, setInvOpen] = useState(true)
  const [mlOpen, setMlOpen] = useState(false)
  const [detailsPrediction, setDetailsPrediction] = useState<any | null>(null)
  const [detailsPredicting, setDetailsPredicting] = useState(false)
  const [detailsSaved, setDetailsSaved] = useState(false)
  const [detailsSaving, setDetailsSaving] = useState(false)
  const [globalSearchQuery, setGlobalSearchQuery] = useState('')

  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isAIChatOpen, setIsAIChatOpen] = useState(false)
  const [aiInput, setAiInput] = useState('')
  const [aiMessages, setAiMessages] = useState<any[]>([
    { sender: 'ai', text: 'Hello Vish! I am GarmentOS AI Assistant. How can I help you manage the factory today? You can select a quick action below.' }
  ])
  const [hrDashboardData, setHRDashboardData] = useState<any>({
    total_workers: 0, present_today: 0, absent_today: 0, leaves_approved: 0, leaves_pending: 0, department_distribution: []
  })
  const [storekeeperDashboardData, setStorekeeperDashboardData] = useState<any>({
    total_items: 0, low_stock_count: 0, total_valuation: 0.0, pending_purchases_count: 0, low_stock_items: []
  })
  const [supervisorDashboardData, setSupervisorDashboardData] = useState<any>({
    active_lines_count: 0, today_target: 0, today_completed: 0, average_efficiency: 0.0, downed_machines_count: 0, downed_machines_list: []
  })
  const [notificationsList, setNotificationsList] = useState<any[]>([])
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [_dashboardLoading, _setDashboardLoading] = useState(false)

  // --- Animations & Transitions States ---
  const slogans = [
    "Smart Manufacturing Starts Here",
    "Data-Driven Apparel Operations",
    "Real-Time Assembly Line Intelligence",
    "Enterprise Resource Control & Diagnostics"
  ]
  const [sloganIdx, setSloganIdx] = useState(0)

  const announcements = [
    "New sewing machinery active on sewing floor",
    "Factory safety week is currently active",
    "Employee Appreciation celebrations scheduled 🎉",
    "Annual garment assembly production target achieved"
  ]
  const [announcementIdx, setAnnouncementIdx] = useState(0)

  // Count-up simulated KPI values
  const [liveWorkers, setLiveWorkers] = useState(0)
  const [livePresent, setLivePresent] = useState(0)
  const [liveLowStock, setLiveLowStock] = useState(0)
  const [liveEfficiency, setLiveEfficiency] = useState(0)

  // AI Thinking multi-step simulation
  const [isAiThinking, setIsAiThinking] = useState(false)
  const [aiThinkingStep, setAiThinkingStep] = useState("")

  // --- Phase 4 State Variables ---
  // Production Management
  const [productionOrders, setProductionOrders] = useState<any[]>([])
  const [productionOrdersLoading, setProductionOrdersLoading] = useState(false)
  const [_productionOrdersError, setProductionOrdersError] = useState<string | null>(null)
  const [productsList, setProductsList] = useState<any[]>([])
  const [customerOrdersList, setCustomerOrdersList] = useState<any[]>([])
  const [productionSearch, setProductionSearch] = useState('')
  const [productionStatusFilter, setProductionStatusFilter] = useState('')
  const [isAddProductionOrderOpen, setIsAddProductionOrderOpen] = useState(false)
  const [isLogProductionEntryOpen, setIsLogProductionEntryOpen] = useState(false)
  const [isProductionOrderDetailsOpen, setIsProductionOrderDetailsOpen] = useState(false)
  const [selectedProductionOrderId, setSelectedProductionOrderId] = useState<string | null>(null)
  const [selectedProductionOrder, setSelectedProductionOrder] = useState<any | null>(null)
  
  const [productionDashboard, setProductionDashboard] = useState<any>({
    today_target: 0,
    completed_qty: 0,
    remaining_qty: 0,
    efficiency: 0.0,
    delayed_orders_count: 0
  })
  
  const [productionReports, setProductionReports] = useState<any>({
    line_performance: [],
    product_performance: []
  })

  const [productionOrderForm, setProductionOrderForm] = useState(() => ({
    customer_order_id: '',
    product_id: '',
    quantity: '',
    planned_start: new Date().toISOString().split('T')[0],
    planned_end: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    priority: 'Medium',
    remarks: ''
  }))

  const [productionEntryForm, setProductionEntryForm] = useState({
    production_order_id: '',
    production_line_id: '',
    date: new Date().toISOString().split('T')[0],
    target: '',
    completed: '',
    reworked: '0',
    rejected: '0',
    remarks: ''
  })

  // Production Line Management
  const [productionLinesList, setProductionLinesList] = useState<any[]>([])
  const [productionLinesLoading, setProductionLinesLoading] = useState(false)
  const [isAddLineOpen, setIsAddLineOpen] = useState(false)
  const [isEditLineOpen, setIsEditLineOpen] = useState(false)
  const [selectedLineId, setSelectedLineId] = useState<number | null>(null)
  const [selectedLine, setSelectedLine] = useState<any | null>(null)
  
  const [lineForm, setLineForm] = useState({
    line_name: '',
    department_id: '',
    supervisor_id: '',
    capacity: '',
    shift: 'Morning',
    status: 'active'
  })

  // Defect Tracking
  const [defectsList, setDefectsList] = useState<any[]>([])
  const [defectsLoading, setDefectsLoading] = useState(false)
  const [defectsError, setDefectsError] = useState<string | null>(null)
  const [defectReports, setDefectReports] = useState<any>({
    top_workers: [],
    top_machines: [],
    top_lines: [],
    top_types: [],
    monthly_trends: []
  })
  const [isAddDefectOpen, setIsAddDefectOpen] = useState(false)
  const [defectForm, setDefectForm] = useState({
    production_order_id: '',
    worker_id: '',
    machine_id: '',
    line_id: '',
    defect_type: 'Broken Stitch',
    quantity: '',
    severity: 'Medium',
    status: 'Open',
    root_cause: 'Worker Error',
    remarks: ''
  })

  // Machine Management
  const [machinesList, setMachinesList] = useState<any[]>([])
  const [machinesLoading, setMachinesLoading] = useState(false)
  const [machinesError, setMachinesError] = useState<string | null>(null)
  const [selectedMachineId, setSelectedMachineId] = useState<string | null>(null)
  const [selectedMachine, setSelectedMachine] = useState<any | null>(null)
  const [isAddMachineOpen, setIsAddMachineOpen] = useState(false)
  const [isEditMachineOpen, setIsEditMachineOpen] = useState(false)
  const [isLogMaintenanceOpen, setIsLogMaintenanceOpen] = useState(false)
  const [isLogBreakdownOpen, setIsLogBreakdownOpen] = useState(false)
  const [machineDashboard, setMachineDashboard] = useState<any>({
    running_machines: 0,
    idle_machines: 0,
    maintenance_machines: 0,
    breakdowns_this_month: 0,
    utilization_pct: 0.0,
    maintenance_cost: 0.0
  })

  const [machineForm, setMachineForm] = useState(() => ({
    machine_code: '',
    machine_name: '',
    brand: '',
    category: 'Sewing',
    purchase_date: new Date().toISOString().split('T')[0],
    warranty_expiry: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    status: 'Active',
    line_id: '',
    department_id: ''
  }))

  const [maintenanceForm, setMaintenanceForm] = useState(() => ({
    maintenance_date: new Date().toISOString().split('T')[0],
    technician: '',
    cost: '',
    description: '',
    next_maintenance: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  }))

  const [breakdownForm, setBreakdownForm] = useState({
    breakdown_date: new Date().toISOString().split('T')[0],
    problem: '',
    repair_cost: '0.0',
    downtime: '',
    resolved_date: ''
  })


  // Setup Axios Auth Header
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
    } else {
      delete axios.defaults.headers.common['Authorization']
    }
  }, [token])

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

  // Generate unique employee number department-wise
  const generateEmployeeNo = (deptId: string) => {
    const selectedDeptObj = departmentsList.find(d => d.department_id.toString() === deptId)
    if (!selectedDeptObj) return ''
    const prefix = selectedDeptObj.department_code ? selectedDeptObj.department_code.toUpperCase() : 'EMP'
    
    // Check existing workers matching department prefix
    const matchingWorkers = workers.filter(w => 
      w.department_id?.toString() === deptId || 
      w.employee_no.toUpperCase().startsWith(prefix)
    )
    
    let maxNum = 1000
    matchingWorkers.forEach(w => {
      const match = w.employee_no.match(/\d+$/)
      if (match) {
        const num = parseInt(match[0], 10)
        if (num > maxNum) maxNum = num
      }
    })
    
    return `${prefix}-${maxNum + 1}`
  }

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
      
      const response = await axios.get<any[]>(`${import.meta.env.VITE_API_URL}/attendance/`, { params })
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
    if (token && (activeTab === 'attendance' || activeTab === 'leaves' || activeTab === 'payroll') && userRole !== 'store_keeper' && workers.length === 0) {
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
        await axios.put(`${import.meta.env.VITE_API_URL}/attendance/${selectedAttendanceId}`, payload)
      } else {
        await axios.post(`${import.meta.env.VITE_API_URL}/attendance/`, payload)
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
  // Fetch Payroll Records
  const fetchPayrolls = async () => {
    if (!token) return
    setPayrollLoading(true)
    setPayrollError(null)
    try {
      const params: any = {}
      if (payrollMonthFilter) params.month = payrollMonthFilter
      if (payrollStatusFilter) params.status = payrollStatusFilter
      const response = await axios.get<any[]>(`${import.meta.env.VITE_API_URL}/payroll/`, { params })
      setPayrollList(response.data)
    } catch (err: any) {
      console.error(err)
      setPayrollError(err.response?.data?.detail || 'Could not fetch payroll records.')
    } finally {
      setPayrollLoading(false)
    }
  }

  // Handle Payroll Form Submit (create payroll sheet)
  const handlePayrollSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setPayrollSubmitting(true)
    setPayrollSubmitError(null)
    try {
      const payload = {
        worker_id: parseInt(payrollForm.worker_id),
        month: payrollForm.month,
        basic: parseFloat(payrollForm.basic),
        incentive: parseFloat(payrollForm.incentive || '0.00'),
        overtime_pay: parseFloat(payrollForm.overtime_pay || '0.00'),
        status: payrollForm.status || 'draft'
      }
      await axios.post(`${import.meta.env.VITE_API_URL}/payroll/`, payload)
      setIsAddPayrollOpen(false)
      fetchPayrolls()
    } catch (err: any) {
      console.error(err)
      setPayrollSubmitError(err.response?.data?.detail || 'Error generating payroll record.')
    } finally {
      setPayrollSubmitting(false)
    }
  }

  // Handle Payroll Approve / Pay
  const handlePayrollStatusChange = async (id: string, newStatus: string) => {
    try {
      await axios.put(`${import.meta.env.VITE_API_URL}/payroll/${id}`, { status: newStatus })
      fetchPayrolls()
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.detail || 'Error updating payroll status.')
    }
  }

  // Handle Payroll Delete
  const handlePayrollDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this payroll record?')) return
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/payroll/${id}`)
      fetchPayrolls()
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.detail || 'Error deleting payroll record.')
    }
  }

  // Trigger payroll fetch when filters or tab change
  useEffect(() => {
    if (token && activeTab === 'payroll') {
      fetchPayrolls()
    }
  }, [payrollMonthFilter, payrollStatusFilter, token, activeTab])

  // Handle Attendance Delete submission
  const handleAttendanceDelete = async () => {
    if (!selectedAttendanceId) return
    setAttendanceSubmitting(true)
    setAttendanceSubmitError(null)
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/attendance/${selectedAttendanceId}`)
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
      
      const response = await axios.get<any[]>(`${import.meta.env.VITE_API_URL}/departments/`, { params })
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
        await axios.put(`${import.meta.env.VITE_API_URL}/departments/${selectedDepartmentId}`, payload)
      } else {
        await axios.post(`${import.meta.env.VITE_API_URL}/departments/`, payload)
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
      await axios.delete(`${import.meta.env.VITE_API_URL}/departments/${selectedDepartmentId}`)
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
      
      const response = await axios.get<any[]>(`${import.meta.env.VITE_API_URL}/designations/`, { params })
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
        await axios.put(`${import.meta.env.VITE_API_URL}/designations/${selectedDesignationId}`, payload)
      } else {
        await axios.post(`${import.meta.env.VITE_API_URL}/designations/`, payload)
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
      await axios.delete(`${import.meta.env.VITE_API_URL}/designations/${selectedDesignationId}`)
      setIsDeleteDesignationOpen(false)
      fetchDesignations()
    } catch (err: any) {
      console.error(err)
      setDesignationSubmitError(err.response?.data?.detail || 'Error deleting designation. Ensure no workers are assigned.')
    } finally {
      setDesignationSubmitting(false)
    }
  }

  // --- ERP Dashboard, Reports, and Notifications API Helpers ---
  const fetchManagerDashboard = async () => {
    if (!token) return
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/dashboard/manager`)
      setManagerDashboardData(response.data)
      setLiveWorkers(response.data.kpis.total_workers || 0)
      setLivePresent(response.data.kpis.present_today || 0)
      setLiveLowStock(response.data.kpis.low_stock_count || 0)
      setLiveEfficiency(response.data.kpis.production_efficiency || 0)
    } catch (err) {
      console.error('Error fetching manager dashboard:', err)
    }
  }

  const fetchHRDashboard = async () => {
    if (!token) return
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/dashboard/hr`)
      setHRDashboardData(response.data)
    } catch (err) {
      console.error('Error fetching HR dashboard:', err)
    }
  }

  const fetchStorekeeperDashboard = async () => {
    if (!token) return
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/dashboard/storekeeper`)
      setStorekeeperDashboardData(response.data)
    } catch (err) {
      console.error('Error fetching Storekeeper dashboard:', err)
    }
  }

  const fetchSupervisorDashboard = async () => {
    if (!token) return
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/dashboard/supervisor`)
      setSupervisorDashboardData(response.data)
    } catch (err) {
      console.error('Error fetching Supervisor dashboard:', err)
    }
  }

  const fetchNotifications = async () => {
    if (!token) return
    try {
      const response = await axios.get<any[]>(`${import.meta.env.VITE_API_URL}/dashboard/notifications`)
      setNotificationsList(response.data)
    } catch (err) {
      console.error('Error fetching notifications:', err)
    }
  }

  const handleDownloadReport = async (reportType: string) => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/reports/${reportType}/download`, {
        responseType: 'blob'
      })
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `${reportType}_report_${new Date().toISOString().split('T')[0]}.csv`)
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (err) {
      console.error('Error downloading report:', err)
      alert('Could not download report.')
    }
  }

  const handleSendAIChat = async (messageText: string) => {
    if (!messageText.trim()) return
    const userMsg = { sender: 'user', text: messageText }
    setAiMessages(prev => [...prev, userMsg])
    setAiInput('')
    
    setIsAiThinking(true)
    setAiThinkingStep("Connecting to GarmentOS Core API...")

    // Add empty AI message placeholder
    setAiMessages(prev => [...prev, { sender: 'ai', text: '', tool_calls: [] }])
    
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/agent/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: messageText })
      })

      if (!response.body) throw new Error("No readable stream available")
      
      const reader = response.body.getReader()
      const decoder = new TextDecoder("utf-8")
      let buffer = ""

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n\n')
        buffer = lines.pop() || '' // last incomplete chunk remains in buffer

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6)
            try {
              const data = JSON.parse(dataStr)

              if (data.type === 'tool_start') {
                setAiThinkingStep(`Using tool: ${data.tool_name}...`)
                setAiMessages(prev => {
                  const newMsgs = [...prev]
                  const lastMsg = newMsgs[newMsgs.length - 1]
                  newMsgs[newMsgs.length - 1] = {
                    ...lastMsg,
                    tool_calls: [
                      ...(lastMsg.tool_calls || []),
                      { name: data.tool_name, arguments: data.arguments, status: 'running' }
                    ]
                  }
                  return newMsgs
                })
              } else if (data.type === 'tool_result') {
                setAiThinkingStep(`Processing results from ${data.tool_name}...`)
                setAiMessages(prev => {
                  const newMsgs = [...prev]
                  const lastMsg = newMsgs[newMsgs.length - 1]
                  const toolIndex = (lastMsg.tool_calls || []).findIndex((t: any) => t.name === data.tool_name && t.status === 'running')
                  if (toolIndex !== -1) {
                    const toolCalls = [...lastMsg.tool_calls]
                    toolCalls[toolIndex] = { ...toolCalls[toolIndex], status: 'completed', result: data.result }
                    newMsgs[newMsgs.length - 1] = { ...lastMsg, tool_calls: toolCalls }
                  }
                  return newMsgs
                })
              } else if (data.type === 'token') {
                setIsAiThinking(false) // We are now streaming text
                setAiThinkingStep("")
                setAiMessages(prev => {
                  const newMsgs = [...prev]
                  const lastMsg = newMsgs[newMsgs.length - 1]
                  newMsgs[newMsgs.length - 1] = { ...lastMsg, text: lastMsg.text + data.content }
                  return newMsgs
                })
              } else if (data.type === 'done') {
                setIsAiThinking(false)
                setAiThinkingStep("")
              } else if (data.type === 'error') {
                setIsAiThinking(false)
                setAiThinkingStep("")
                setAiMessages(prev => {
                  const newMsgs = [...prev]
                  const lastMsg = newMsgs[newMsgs.length - 1]
                  newMsgs[newMsgs.length - 1] = {
                    ...lastMsg,
                    text: lastMsg.text + `\n\n[Agent Error: ${data.message}]`
                  }
                  return newMsgs
                })
              }
            } catch (err) {
              console.error("Error parsing SSE JSON:", err, dataStr)
            }
          }
        }
      }
    } catch (error) {
      console.error("Streaming error:", error)
      setIsAiThinking(false)
      setAiThinkingStep("")
      setAiMessages(prev => {
        const newMsgs = [...prev]
        newMsgs[newMsgs.length - 1].text += "\n\n[Connection failed]"
        return newMsgs
      })
    }
  }

  // --- Phase 4 API Helper Functions ---
  // Production Management
  const fetchProductionOrders = async () => {
    if (!token) return
    setProductionOrdersLoading(true)
    setProductionOrdersError(null)
    try {
      const params: any = {}
      if (productionSearch) params.search = productionSearch
      if (productionStatusFilter) params.status = productionStatusFilter
      const response = await axios.get<any[]>(`${import.meta.env.VITE_API_URL}/production/`, { params })
      setProductionOrders(response.data)
    } catch (err: any) {
      console.error(err)
      setProductionOrdersError(err.response?.data?.detail || 'Could not fetch production orders.')
    } finally {
      setProductionOrdersLoading(false)
    }
  }

  const fetchProducts = async () => {
    try {
      const response = await axios.get<any[]>(`${import.meta.env.VITE_API_URL}/production/products`)
      setProductsList(response.data)
    } catch (err) {
      console.error('Error fetching products:', err)
    }
  }

  const fetchCustomerOrders = async () => {
    try {
      const response = await axios.get<any[]>(`${import.meta.env.VITE_API_URL}/production/customer-orders`)
      setCustomerOrdersList(response.data)
    } catch (err) {
      console.error('Error fetching customer orders:', err)
    }
  }

  const fetchProductionDashboard = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/production/dashboard`)
      setProductionDashboard(response.data)
    } catch (err) {
      console.error('Error fetching production dashboard:', err)
    }
  }

  const fetchProductionReports = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/production/reports`)
      setProductionReports(response.data)
    } catch (err) {
      console.error('Error fetching production reports:', err)
    }
  }

  const handleProductionSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setProductionOrdersLoading(true)
    setProductionOrdersError(null)
    try {
      const payload = {
        customer_order_id: productionOrderForm.customer_order_id || null,
        product_id: productionOrderForm.product_id,
        quantity: parseInt(productionOrderForm.quantity),
        planned_start: productionOrderForm.planned_start,
        planned_end: productionOrderForm.planned_end,
        priority: productionOrderForm.priority,
        remarks: productionOrderForm.remarks || null
      }
      
      await axios.post(`${import.meta.env.VITE_API_URL}/production/`, payload)
      setIsAddProductionOrderOpen(false)
      fetchProductionOrders()
      fetchProductionDashboard()
      fetchProductionReports()
    } catch (err: any) {
      console.error(err)
      setProductionOrdersError(err.response?.data?.detail || 'Error creating production order.')
    } finally {
      setProductionOrdersLoading(false)
    }
  }

  const handleProductionDelete = async (poId: string) => {
    if (!window.confirm('Are you sure you want to delete this production order?')) return
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/production/${poId}`)
      fetchProductionOrders()
      fetchProductionDashboard()
      fetchProductionReports()
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.detail || 'Error deleting production order.')
    }
  }

  const handleDailyEntrySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setProductionOrdersLoading(true)
    setProductionOrdersError(null)
    try {
      const payload = {
        production_order_id: productionEntryForm.production_order_id,
        production_line_id: parseInt(productionEntryForm.production_line_id),
        date: productionEntryForm.date,
        target: parseInt(productionEntryForm.target),
        completed: parseInt(productionEntryForm.completed),
        reworked: parseInt(productionEntryForm.reworked || '0'),
        rejected: parseInt(productionEntryForm.rejected || '0'),
        remarks: productionEntryForm.remarks || null
      }
      
      await axios.post(`${import.meta.env.VITE_API_URL}/production/entries`, payload)
      setIsLogProductionEntryOpen(false)
      fetchProductionOrders()
      fetchProductionDashboard()
      fetchProductionReports()
    } catch (err: any) {
      console.error(err)
      setProductionOrdersError(err.response?.data?.detail || 'Error logging daily production entry.')
    } finally {
      setProductionOrdersLoading(false)
    }
  }

  // Production Line setup Helpers
  const fetchProductionLines = async () => {
    if (!token) return
    setProductionLinesLoading(true)
    try {
      const response = await axios.get<any[]>(`${import.meta.env.VITE_API_URL}/production-lines/`)
      setProductionLinesList(response.data)
    } catch (err) {
      console.error('Error fetching production lines:', err)
    } finally {
      setProductionLinesLoading(false)
    }
  }

  const handleLineSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setProductionLinesLoading(true)
    try {
      const payload = {
        line_name: lineForm.line_name,
        department_id: lineForm.department_id ? parseInt(lineForm.department_id) : null,
        supervisor_id: lineForm.supervisor_id ? parseInt(lineForm.supervisor_id) : null,
        capacity: parseInt(lineForm.capacity),
        shift: lineForm.shift,
        status: lineForm.status
      }
      
      if (isAddLineOpen) {
        await axios.post(`${import.meta.env.VITE_API_URL}/production-lines/`, payload)
        setIsAddLineOpen(false)
      } else {
        await axios.put(`${import.meta.env.VITE_API_URL}/production-lines/${selectedLineId}`, payload)
        setIsEditLineOpen(false)
      }
      fetchProductionLines()
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.detail || 'Error saving line configuration.')
    } finally {
      setProductionLinesLoading(false)
    }
  }

  const handleLineDelete = async (lineId: number) => {
    if (!window.confirm('Are you sure you want to delete this production line?')) return
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/production-lines/${lineId}`)
      fetchProductionLines()
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.detail || 'Error deleting production line.')
    }
  }

  const handleAssignWorker = async (lineId: number, workerId: number) => {
    try {
      await axios.post(`${import.meta.env.VITE_API_URL}/production-lines/${lineId}/assign-worker`, null, { params: { worker_id: workerId } })
      fetchProductionLines()
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.detail || 'Error assigning worker.')
    }
  }

  const handleRemoveWorker = async (lineId: number, workerId: number) => {
    if (!window.confirm('Remove this worker from this production line?')) return
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/production-lines/${lineId}/remove-worker/${workerId}`)
      fetchProductionLines()
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.detail || 'Error removing worker.')
    }
  }

  const handleAssignMachine = async (lineId: number, machineId: string) => {
    try {
      await axios.post(`${import.meta.env.VITE_API_URL}/production-lines/${lineId}/assign-machine`, null, { params: { machine_id: machineId } })
      fetchProductionLines()
      fetchMachines() // Refresh status
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.detail || 'Error assigning machine.')
    }
  }

  const handleRemoveMachine = async (lineId: number, machineId: string) => {
    if (!window.confirm('Remove this machine from this production line?')) return
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/production-lines/${lineId}/remove-machine/${machineId}`)
      fetchProductionLines()
      fetchMachines() // Refresh status
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.detail || 'Error removing machine.')
    }
  }

  // Defects tracking Helpers
  const fetchDefects = async () => {
    if (!token) return
    setDefectsLoading(true)
    setDefectsError(null)
    try {
      const response = await axios.get<any[]>(`${import.meta.env.VITE_API_URL}/defects/`)
      setDefectsList(response.data)
    } catch (err: any) {
      console.error(err)
      setDefectsError(err.response?.data?.detail || 'Could not fetch defects log.')
    } finally {
      setDefectsLoading(false)
    }
  }

  const fetchDefectReports = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/defects/reports`)
      setDefectReports(response.data)
    } catch (err) {
      console.error(err)
    }
  }

  const handleDefectSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setDefectsLoading(true)
    setDefectsError(null)
    try {
      const payload = {
        production_order_id: defectForm.production_order_id,
        worker_id: parseInt(defectForm.worker_id),
        machine_id: defectForm.machine_id,
        line_id: parseInt(defectForm.line_id),
        defect_type: defectForm.defect_type,
        quantity: parseInt(defectForm.quantity),
        severity: defectForm.severity,
        status: defectForm.status,
        root_cause: defectForm.root_cause || null,
        remarks: defectForm.remarks || null
      }
      
      await axios.post(`${import.meta.env.VITE_API_URL}/defects/`, payload)
      setIsAddDefectOpen(false)
      fetchDefects()
      fetchDefectReports()
    } catch (err: any) {
      console.error(err)
      setDefectsError(err.response?.data?.detail || 'Error logging defect record.')
    } finally {
      setDefectsLoading(false)
    }
  }

  const handleDefectDelete = async (defectId: string) => {
    if (!window.confirm('Delete this defect record?')) return
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/defects/${defectId}`)
      fetchDefects()
      fetchDefectReports()
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.detail || 'Error deleting defect record.')
    }
  }

  // Machines Management Helpers
  const fetchMachines = async () => {
    if (!token) return
    setMachinesLoading(true)
    setMachinesError(null)
    try {
      const response = await axios.get<any[]>(`${import.meta.env.VITE_API_URL}/machines/`)
      setMachinesList(response.data)
    } catch (err: any) {
      console.error(err)
      setMachinesError(err.response?.data?.detail || 'Could not fetch machines list.')
    } finally {
      setMachinesLoading(false)
    }
  }

  const fetchMachineDashboard = async () => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/machines/dashboard`)
      setMachineDashboard(response.data)
    } catch (err) {
      console.error(err)
    }
  }

  const handleMachineSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setMachinesLoading(true)
    setMachinesError(null)
    try {
      const payload = {
        machine_code: machineForm.machine_code,
        machine_name: machineForm.machine_name,
        brand: machineForm.brand || null,
        category: machineForm.category,
        purchase_date: machineForm.purchase_date || null,
        warranty_expiry: machineForm.warranty_expiry || null,
        status: machineForm.status,
        line_id: machineForm.line_id ? parseInt(machineForm.line_id) : null,
        department_id: machineForm.department_id ? parseInt(machineForm.department_id) : null
      }
      
      if (isAddMachineOpen) {
        await axios.post(`${import.meta.env.VITE_API_URL}/machines/`, payload)
        setIsAddMachineOpen(false)
      } else {
        await axios.put(`${import.meta.env.VITE_API_URL}/machines/${selectedMachineId}`, payload)
        setIsEditMachineOpen(false)
      }
      fetchMachines()
      fetchMachineDashboard()
      fetchProductionLines() // Refresh allocations
    } catch (err: any) {
      console.error(err)
      setMachinesError(err.response?.data?.detail || 'Error saving machine.')
    } finally {
      setMachinesLoading(false)
    }
  }

  const handleMachineDelete = async (machineId: string) => {
    if (!window.confirm('Are you sure you want to delete this machine?')) return
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/machines/${machineId}`)
      fetchMachines()
      fetchMachineDashboard()
      fetchProductionLines()
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.detail || 'Error deleting machine.')
    }
  }

  const handleMaintenanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedMachineId) return
    setMachinesLoading(true)
    try {
      const payload = {
        maintenance_date: maintenanceForm.maintenance_date,
        technician: maintenanceForm.technician,
        cost: parseFloat(maintenanceForm.cost || '0.0'),
        description: maintenanceForm.description || null,
        next_maintenance: maintenanceForm.next_maintenance || null
      }
      await axios.post(`${import.meta.env.VITE_API_URL}/machines/${selectedMachineId}/maintenance`, payload)
      setIsLogMaintenanceOpen(false)
      fetchMachines()
      fetchMachineDashboard()
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.detail || 'Error logging maintenance.')
    } finally {
      setMachinesLoading(false)
    }
  }

  const handleBreakdownSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedMachineId) return
    setMachinesLoading(true)
    try {
      const payload = {
        breakdown_date: breakdownForm.breakdown_date,
        problem: breakdownForm.problem,
        repair_cost: parseFloat(breakdownForm.repair_cost || '0.0'),
        downtime: parseFloat(breakdownForm.downtime || '0.0'),
        resolved_date: breakdownForm.resolved_date || null
      }
      await axios.post(`${import.meta.env.VITE_API_URL}/machines/${selectedMachineId}/breakdown`, payload)
      setIsLogBreakdownOpen(false)
      fetchMachines()
      fetchMachineDashboard()
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.detail || 'Error logging breakdown.')
    } finally {
      setMachinesLoading(false)
    }
  }

  // Fetch Suppliers list
  const fetchSuppliers = async () => {
    if (!token) return
    setSuppliersLoading(true)
    setSuppliersError(null)
    try {
      const params: any = {}
      if (suppliersSearch) params.search = suppliersSearch
      if (suppliersStatusFilter) params.status = suppliersStatusFilter
      if (suppliersCountryFilter) params.country = suppliersCountryFilter
      
      const response = await axios.get<any[]>(`${import.meta.env.VITE_API_URL}/suppliers/`, { params })
      setSuppliersList(response.data)
    } catch (err: any) {
      console.error(err)
      setSuppliersError(err.response?.data?.detail || 'Could not fetch suppliers.')
    } finally {
      setSuppliersLoading(false)
    }
  }

  // Handle Supplier registration (Add/Edit)
  const handleSupplierSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSupplierSubmitting(true)
    setSupplierSubmitError(null)
    try {
      const payload = { ...supplierForm }
      if (isAddSupplierOpen) {
        await axios.post(`${import.meta.env.VITE_API_URL}/suppliers/`, payload)
        setIsAddSupplierOpen(false)
      } else {
        await axios.put(`${import.meta.env.VITE_API_URL}/suppliers/${selectedSupplierId}`, payload)
        setIsEditSupplierOpen(false)
        if (selectedSupplierId === selectedSupplier?.id) {
          // Refresh active profile view
          const details = await axios.get(`${import.meta.env.VITE_API_URL}/suppliers/${selectedSupplierId}`)
          setSelectedSupplier(details.data)
        }
      }
      fetchSuppliers()
    } catch (err: any) {
      console.error(err)
      setSupplierSubmitError(err.response?.data?.detail || 'Error saving supplier. Check details.')
    } finally {
      setSupplierSubmitting(false)
    }
  }

  // Handle Supplier Soft Delete
  const handleSupplierDelete = async (supplierId: string) => {
    if (!window.confirm('Are you sure you want to deactivate this supplier? (This is a soft delete)')) return
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL}/suppliers/${supplierId}`)
      fetchSuppliers()
      if (selectedSupplierId === supplierId) {
        setIsSupplierProfileOpen(false)
      }
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.detail || 'Error deleting supplier.')
    }
  }

  // Handle Supplier Performance Rating
  const handleSupplierRateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedSupplierId) return
    setSupplierSubmitting(true)
    setSupplierSubmitError(null)
    try {
      await axios.put(`${import.meta.env.VITE_API_URL}/suppliers/${selectedSupplierId}/rate`, ratingForm)
      setIsRateSupplierOpen(false)
      fetchSuppliers()
      if (selectedSupplierId === selectedSupplier?.id) {
        // Refresh profile
        const details = await axios.get(`${import.meta.env.VITE_API_URL}/suppliers/${selectedSupplierId}`)
        setSelectedSupplier(details.data)
      }
    } catch (err: any) {
      console.error(err)
      setSupplierSubmitError(err.response?.data?.detail || 'Error rating supplier.')
    } finally {
      setSupplierSubmitting(false)
    }
  }

  // Fetch Purchase Orders
  const fetchPurchaseOrders = async () => {
    if (!token) return
    setPurchaseOrdersLoading(true)
    setPurchaseOrdersError(null)
    try {
      const params: any = {}
      if (purchaseSearch) params.search = purchaseSearch
      if (purchaseStatusFilter) params.status = purchaseStatusFilter
      const response = await axios.get<any[]>(`${import.meta.env.VITE_API_URL}/purchase-orders`, { params })
      setPurchaseOrdersList(response.data)
    } catch (err: any) {
      console.error(err)
      setPurchaseOrdersError(err.response?.data?.detail || 'Could not fetch purchase orders.')
    } finally {
      setPurchaseOrdersLoading(false)
    }
  }

  // Fetch Purchase Dashboard Stats
  const fetchPurchaseDashboard = async () => {
    if (!token) return
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/purchase-orders/dashboard`)
      setPurchaseDashboard(response.data)
    } catch (err) {
      console.error(err)
    }
  }

  // Fetch Single PO Details
  const fetchPODetails = async (poId: string) => {
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/purchase-orders/${poId}`)
      setSelectedPO(response.data)
    } catch (err) {
      console.error('Error fetching PO details:', err)
    }
  }

  // Handle PO Creation Submit
  const handlePOSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setPurchaseSubmitting(true)
    setPurchaseSubmitError(null)
    try {
      const itemsPayload = poForm.items.map(item => ({
        inventory_item_id: item.inventory_item_id,
        quantity: parseFloat(item.quantity),
        unit_price: parseFloat(item.unit_price),
        discount: parseFloat(item.discount || '0')
      }))
      
      const payload = {
        supplier_id: poForm.supplier_id,
        expected_date: poForm.expected_date,
        remarks: poForm.remarks,
        items: itemsPayload
      }
      
      await axios.post(`${import.meta.env.VITE_API_URL}/purchase-orders`, payload)
      setIsAddPOOpen(false)
      fetchPurchaseOrders()
      fetchPurchaseDashboard()
    } catch (err: any) {
      console.error(err)
      setPurchaseSubmitError(err.response?.data?.detail || 'Error creating purchase order.')
    } finally {
      setPurchaseSubmitting(false)
    }
  }

  // Handle PO Approval
  const handlePOApprove = async (poId: string) => {
    if (!window.confirm('Are you sure you want to approve this purchase order?')) return
    try {
      await axios.post(`${import.meta.env.VITE_API_URL}/purchase-orders/${poId}/approve`)
      fetchPurchaseOrders()
      fetchPODetails(poId)
      fetchPurchaseDashboard()
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.detail || 'Error approving order.')
    }
  }

  // Handle PO Rejection
  const handlePOReject = async (poId: string) => {
    const reason = window.prompt('Enter reason for rejection:')
    if (reason === null) return
    try {
      await axios.post(`${import.meta.env.VITE_API_URL}/purchase-orders/${poId}/reject`, null, { params: { remarks: reason } })
      fetchPurchaseOrders()
      fetchPODetails(poId)
      fetchPurchaseDashboard()
    } catch (err: any) {
      console.error(err)
      alert(err.response?.data?.detail || 'Error rejecting order.')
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
      
      const response = await axios.get<any[]>(`${import.meta.env.VITE_API_URL}/inventory/items`, { params })
      setInventoryList(response.data)
    } catch (err: any) {
      console.error(err)
      setInventoryError(err.response?.data?.detail || 'Could not fetch inventory items.')
    } finally {
      setInventoryLoading(false)
    }
  }

  // Handle PO Goods Received Log
  const handlePOReceiveSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedPOId) return
    setPurchaseSubmitting(true)
    setPurchaseSubmitError(null)
    try {
      const itemsPayload = Object.keys(receiptForm.items).map(itemId => ({
        item_id: itemId,
        quantity: parseFloat(receiptForm.items[itemId] || '0')
      })).filter(item => item.quantity > 0)
      
      if (itemsPayload.length === 0) {
        throw new Error('Please specify received quantities for at least one item.')
      }
      
      const payload = {
        items: itemsPayload,
        remarks: receiptForm.remarks
      }
      
      await axios.post(`${import.meta.env.VITE_API_URL}/purchase-orders/${selectedPOId}/receive`, payload)
      setIsLogReceiptOpen(false)
      fetchPurchaseOrders()
      fetchPODetails(selectedPOId)
      fetchInventoryItems() // Refresh stock items
    } catch (err: any) {
      console.error(err)
      setPurchaseSubmitError(err.message || err.response?.data?.detail || 'Error logging goods receipt.')
    } finally {
      setPurchaseSubmitting(false)
    }
  }

  // Handle PO Payment Log
  const handlePOPaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedPOId) return
    setPurchaseSubmitting(true)
    setPurchaseSubmitError(null)
    try {
      const payload = {
        amount: parseFloat(paymentForm.amount),
        payment_method: paymentForm.payment_method,
        transaction_reference: paymentForm.transaction_reference,
        status: paymentForm.status
      }
      
      await axios.post(`${import.meta.env.VITE_API_URL}/purchase-payments`, payload, { params: { purchase_order_id: selectedPOId } })
      setIsLogPaymentOpen(false)
      fetchPurchaseOrders()
      fetchPODetails(selectedPOId)
      fetchPurchaseDashboard()
    } catch (err: any) {
      console.error(err)
      setPurchaseSubmitError(err.response?.data?.detail || 'Error logging payment.')
    } finally {
      setPurchaseSubmitting(false)
    }
  }

  // Slideshow intervals for Slogans and Announcements
  useEffect(() => {
    const sloganTimer = setInterval(() => {
      setSloganIdx((prev) => (prev + 1) % slogans.length)
    }, 5000)
    
    const announcementTimer = setInterval(() => {
      setAnnouncementIdx((prev) => (prev + 1) % announcements.length)
    }, 6000)

    return () => {
      clearInterval(sloganTimer)
      clearInterval(announcementTimer)
    }
  }, [])

  // Load when activeTab or filters change
  useEffect(() => {
    if (token) {
      fetchNotifications() // Load real-time alerts
      
      if (activeTab === 'dashboard') {
        if (userRole === 'manager') {
          fetchManagerDashboard()
        } else if (userRole === 'hr_officer') {
          fetchHRDashboard()
        } else if (userRole === 'store_keeper') {
          fetchStorekeeperDashboard()
        } else if (userRole === 'supervisor') {
          fetchSupervisorDashboard()
        }
      } else if (activeTab === 'suppliers') {
        fetchSuppliers()
      } else if (activeTab === 'purchases') {
        fetchPurchaseOrders()
        fetchPurchaseDashboard()
        fetchSuppliers() // Needed for dropdown selection in PO drafting
        fetchInventoryItems() // Needed for items selection in PO drafting
      } else if (activeTab === 'production') {
        fetchProductionOrders()
        fetchProductionDashboard()
        fetchProductionReports()
        fetchProducts()
        fetchCustomerOrders()
        fetchProductionLines() // For lines mapping in entry form
      } else if (activeTab === 'lines') {
        fetchProductionLines()
        fetchWorkers() // For worker assignments
        fetchMachines() // For machine assignments
        fetchDepartments() // For line registrations
      } else if (activeTab === 'defects') {
        fetchDefects()
        fetchDefectReports()
        fetchProductionOrders() // For PO mapping
        fetchWorkers() // For worker mapping
        fetchMachines() // For machine mapping
        fetchProductionLines() // For line mapping
      } else if (activeTab === 'machines') {
        fetchMachines()
        fetchMachineDashboard()
        fetchProductionLines() // For lines mapping
        fetchDepartments() // For department mapping
      }
    }
  }, [activeTab, token, userRole, suppliersSearch, suppliersStatusFilter, suppliersCountryFilter, purchaseSearch, purchaseStatusFilter, productionSearch, productionStatusFilter])

  // Fetch Inventory Dashboard Stats
  const fetchInventoryDashboard = async () => {
    if (!token) return
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/inventory/dashboard`)
      setInventoryDashboard(response.data)
    } catch (err) {
      console.error('Error fetching inventory dashboard:', err)
    }
  }

  // Fetch Inventory Item Transactions History
  const fetchInventoryHistory = async (itemId: number) => {
    if (!token) return
    try {
      const response = await axios.get(`${import.meta.env.VITE_API_URL}/inventory/items/${itemId}/transactions`)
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
        await axios.post(`${import.meta.env.VITE_API_URL}/inventory/items`, payload)
        setIsAddItemOpen(false)
      } else {
        await axios.put(`${import.meta.env.VITE_API_URL}/inventory/items/${selectedItemId}`, payload)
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
      await axios.delete(`${import.meta.env.VITE_API_URL}/inventory/items/${itemId}`)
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
      
      await axios.post(`${import.meta.env.VITE_API_URL}/inventory/items/${selectedItemId}/transactions`, payload)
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
      const url = userRole === 'worker' ? `${import.meta.env.VITE_API_URL}/leaves/my-leaves` : `${import.meta.env.VITE_API_URL}/leaves/report`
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
      const todayRes = await axios.get<any[]>(`${import.meta.env.VITE_API_URL}/leaves/today`)
      setTodayOnLeaveCount(todayRes.data.length)
      
      const pendingRes = await axios.get<any[]>(`${import.meta.env.VITE_API_URL}/leaves/pending`)
      setPendingLeaveCount(pendingRes.data.length)
      
      const statsRes = await axios.get<any[]>(`${import.meta.env.VITE_API_URL}/leaves/department-stats`)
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
        reason: userRole !== 'worker' 
          ? `[${leaveForm.request_source || 'Email'}] ${leaveForm.reason || ''}` 
          : (leaveForm.reason || null),
        attachment: leaveForm.attachment || null
      }
      
      // If HR/Manager is applying, allow them to specify worker_id
      if (userRole !== 'worker' && leaveForm.worker_id) {
        payload.worker_id = parseInt(leaveForm.worker_id)
      }

      await axios.post(`${import.meta.env.VITE_API_URL}/leaves/apply`, payload)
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
      await axios.put(`${import.meta.env.VITE_API_URL}/leaves/cancel/${leaveId}`)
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
      await axios.put(`${import.meta.env.VITE_API_URL}/leaves/${leaveId}/approve`)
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
      await axios.put(`${import.meta.env.VITE_API_URL}/leaves/${leaveId}/reject`)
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

      if (err.code === 'ERR_NETWORK') {
        setLoginError(`Unable to reach the backend server. Start the API on ${import.meta.env.VITE_API_URL} and try again.`)
      } else if (err.response?.data?.detail) {
        setLoginError(err.response.data.detail)
      } else {
        setLoginError(err.message || 'Invalid email or password.')
      }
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

      if (err.code === 'ERR_NETWORK') {
        setLoginError(`Unable to reach the backend server. Start the API on ${import.meta.env.VITE_API_URL} and try again.`)
      } else if (err.response?.data?.detail) {
        setLoginError(err.response.data.detail)
      } else {
        setLoginError('Failed to perform demo login.')
      }
    } finally {
      setLoginLoading(false)
    }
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

    const departmentMatch = departmentsList.find(d => d.department_name === worker.department)
    const designationMatch = designationsList.find(d => d.designation_name === worker.designation)

    setFormData({
      employee_no: worker.employee_no,
      first_name: worker.first_name,
      last_name: worker.last_name,
      gender: worker.gender,
      date_of_birth: worker.date_of_birth,
      phone: worker.phone,
      email: worker.email || '',
      address: worker.address,
      department_id: departmentMatch?.department_id?.toString() || '',
      department: worker.department,
      designation_id: designationMatch?.designation_id?.toString() || '',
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

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setSubmitError(null)
    try {
      await axios.post(API_BASE_URL, {
        ...formData,
        department_id: formData.department_id ? parseInt(formData.department_id) : null,
        designation_id: formData.designation_id ? parseInt(formData.designation_id) : null,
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
        designation_id: formData.designation_id ? parseInt(formData.designation_id) : null,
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
      <div className="flex min-h-screen bg-zinc-950 text-zinc-100 font-sans">
        {/* Left Column: Industrial Factory Visual & Slogan Carousel */}
        <div className="hidden lg:flex lg:w-1/2 relative items-center justify-center overflow-hidden">
          {/* Background Factory visual with dark mask */}
          <div 
            className="absolute inset-0 bg-cover bg-center transition-all duration-1000 scale-105"
            style={{ 
              backgroundImage: 'url("/login_factory_bg.png")',
              filter: 'brightness(0.35) contrast(1.1)' 
            }}
          ></div>
          {/* Subtle gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-zinc-950/60 pointer-events-none"></div>

          {/* Slogans Slideshow Container */}
          <div className="relative text-center max-w-lg px-8 space-y-4 z-10">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-650 flex items-center justify-center font-bold text-white text-3xl mx-auto shadow-xl shadow-violet-500/20 mb-6">
              G
            </div>
            <div key={sloganIdx} className="space-y-2 animate-slogan-fade">
              <h2 className="text-3xl font-extrabold tracking-tight text-white m-0">GarmentOS Enterprise</h2>
              <p className="text-zinc-350 text-sm font-semibold tracking-wider uppercase font-mono mt-1">
                {slogans[sloganIdx]}
              </p>
            </div>
            <div className="flex justify-center gap-2 mt-8">
              {slogans.map((_, idx) => (
                <span 
                  key={idx} 
                  className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${sloganIdx === idx ? 'bg-violet-500 w-4' : 'bg-zinc-700'}`}
                ></span>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Glassmorphism Login Card */}
        <div className="w-full lg:w-1/2 flex items-center justify-center p-8 sm:p-12 bg-zinc-900/10">
          <div className="w-full max-w-md space-y-8 bg-zinc-900/40 border border-zinc-800/40 p-8 rounded-2xl shadow-2xl backdrop-blur-md relative overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
            {/* Decorative glows */}
            <div className="absolute -top-12 -right-12 w-40 h-40 bg-violet-600/5 rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute -bottom-12 -left-12 w-40 h-40 bg-indigo-600/5 rounded-full blur-3xl pointer-events-none"></div>

            <div className="text-center lg:text-left space-y-2 relative">
              {/* Logo shown on mobile only */}
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center font-bold text-white text-lg lg:hidden shadow-lg mb-4">
                G
              </div>
              <h2 className="text-xl font-bold tracking-tight text-white m-0">Sign in to GarmentOS</h2>
              <p className="text-xs text-zinc-500 mt-0.5">Enter credentials to gain access to factory floor logs</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4 relative">
              {loginError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-450 text-xs rounded-lg font-medium text-center">
                  {loginError}
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold text-zinc-500 mb-1.5 uppercase tracking-wider">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. manager@garmentos.com"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full px-4 py-2 bg-zinc-950 border border-zinc-800/40 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-violet-500 placeholder-zinc-700"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-zinc-500 mb-1.5 uppercase tracking-wider">Password</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full px-4 py-2 bg-zinc-950 border border-zinc-800/40 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-violet-500 placeholder-zinc-700"
                />
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full py-2.5 bg-gradient-to-r from-violet-600 to-indigo-650 hover:from-violet-500 hover:to-indigo-600 font-bold text-xs text-white rounded-xl shadow-lg cursor-pointer transition-all active:scale-[0.98]"
              >
                {loginLoading ? 'Signing In...' : 'Sign In'}
              </button>
            </form>

            {/* Quick Demo Section */}
            <div className="pt-6 border-t border-zinc-800/40 space-y-3 relative">
              <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider block text-center lg:text-left">Quick Demo Portals</span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={() => handleDemoLogin('manager@garmentos.com')}
                  className="px-3 py-2 bg-zinc-950 border border-zinc-800/40 hover:border-zinc-700/60 text-zinc-300 rounded-xl hover:bg-zinc-850/40 transition-all cursor-pointer text-left flex flex-col justify-between"
                >
                  <span className="font-bold text-white text-xs">Manager</span>
                  <span className="text-[9px] text-zinc-500 block mt-0.5">Vish (Full Access)</span>
                </button>
                
                <button
                  onClick={() => handleDemoLogin('hr@garmentos.com')}
                  className="px-3 py-2 bg-zinc-950 border border-zinc-800/40 hover:border-zinc-700/60 text-zinc-300 rounded-xl hover:bg-zinc-850/40 transition-all cursor-pointer text-left flex flex-col justify-between"
                >
                  <span className="font-bold text-white text-xs">HR Officer</span>
                  <span className="text-[9px] text-zinc-500 block mt-0.5">Personnel Access</span>
                </button>

                <button
                  onClick={() => handleDemoLogin('supervisor@garmentos.com')}
                  className="px-3 py-2 bg-zinc-950 border border-zinc-800/40 hover:border-zinc-700/60 text-zinc-300 rounded-xl hover:bg-zinc-850/40 transition-all cursor-pointer text-left flex flex-col justify-between"
                >
                  <span className="font-bold text-white text-xs">Supervisor</span>
                  <span className="text-[9px] text-zinc-500 block mt-0.5">Line Operations</span>
                </button>

                <button
                  onClick={() => handleDemoLogin('storekeeper@garmentos.com')}
                  className="px-3 py-2 bg-zinc-950 border border-zinc-800/40 hover:border-zinc-700/60 text-zinc-300 rounded-xl hover:bg-zinc-850/40 transition-all cursor-pointer text-left flex flex-col justify-between"
                >
                  <span className="font-bold text-white text-xs">Store Keeper</span>
                  <span className="text-[9px] text-zinc-500 block mt-0.5">Inventory Portal</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // 2. RENDER MAIN DASHBOARD VIEW
  return (
    <div className="flex min-h-screen bg-zinc-950 text-zinc-100 font-sans antialiased">
      <aside className="w-[280px] bg-zinc-900/60 backdrop-blur-lg flex flex-col justify-between shrink-0 border-r border-zinc-800/40 relative">
        <div className="flex flex-col h-full overflow-y-auto">
          {/* Logo / Header */}
          <div className="h-16 flex items-center gap-3 px-6 border-b border-zinc-800/40 bg-zinc-900/10">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center font-bold text-white shadow-lg shadow-violet-500/20">
              G
            </div>
            <span className="font-bold text-base tracking-wider bg-gradient-to-r from-white to-zinc-400 bg-clip-text text-transparent">
              GarmentOS
            </span>
            <span className="text-[9px] bg-violet-600/10 border border-violet-500/20 text-violet-400 font-bold px-1.5 py-0.5 rounded-full ml-auto">v1.2</span>
          </div>

          {/* Navigation Accordions */}
          <nav className="p-4 space-y-2.5 flex-1">
            {/* 1. OPERATIONS Accordion Group */}
            <div className="space-y-1">
              <button
                onClick={() => setActiveAccordionGroup(activeAccordionGroup === 'operations' ? null : 'operations')}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider text-zinc-400 hover:text-white cursor-pointer transition-colors"
              >
                <span>📋 Operations</span>
                <span className={`transition-transform duration-200 text-[8px] ${activeAccordionGroup === 'operations' ? 'rotate-90' : ''}`}>▶</span>
              </button>
              {activeAccordionGroup === 'operations' && (
                <div className="pl-3 space-y-1 animate-in fade-in slide-in-from-top-1 duration-150">
                  <button
                    onClick={() => {
                      setActiveTab('dashboard')
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-semibold transition-all cursor-pointer ${
                      activeTab === 'dashboard' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-850/30'
                    }`}
                  >
                    <span>🏠 Core Dashboard</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('reports')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-semibold transition-all cursor-pointer ${
                      activeTab === 'reports' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-850/30'
                    }`}
                  >
                    <span>Historical Reports</span>
                  </button>
                </div>
              )}
            </div>

            {/* 2. WORKFORCE Accordion Group */}
            <div className="space-y-1">
              <button
                onClick={() => setActiveAccordionGroup(activeAccordionGroup === 'workforce' ? null : 'workforce')}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider text-zinc-400 hover:text-white cursor-pointer transition-colors"
              >
                <span>👥 Workforce</span>
                <span className={`transition-transform duration-200 text-[8px] ${activeAccordionGroup === 'workforce' ? 'rotate-90' : ''}`}>▶</span>
              </button>
              {activeAccordionGroup === 'workforce' && (
                <div className="pl-3 space-y-1 animate-in fade-in slide-in-from-top-1 duration-150">
                  <button
                    onClick={() => setActiveTab('workers')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium transition-all cursor-pointer ${
                      activeTab === 'workers' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-850/30'
                    }`}
                  >
                    <span>Workers Registry</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('attendance')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium transition-all cursor-pointer ${
                      activeTab === 'attendance' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-850/30'
                    }`}
                  >
                    <span>Attendance Logs</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('leaves')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium transition-all cursor-pointer ${
                      activeTab === 'leaves' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-850/30'
                    }`}
                  >
                    <span>Leave Requests</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('payroll')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium transition-all cursor-pointer ${
                      activeTab === 'payroll' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-850/30'
                    }`}
                  >
                    <span>Payroll System</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('departments')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium transition-all cursor-pointer ${
                      activeTab === 'departments' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-850/30'
                    }`}
                  >
                    <span>Departments</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('designations')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium transition-all cursor-pointer ${
                      activeTab === 'designations' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-850/30'
                    }`}
                  >
                    <span>Designations</span>
                  </button>
                </div>
              )}
            </div>

            {/* 3. SUPPLY CHAIN Accordion Group */}
            <div className="space-y-1">
              <button
                onClick={() => setActiveAccordionGroup(activeAccordionGroup === 'supply_chain' ? null : 'supply_chain')}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider text-zinc-400 hover:text-white cursor-pointer transition-colors"
              >
                <span>📦 Supply Chain</span>
                <span className={`transition-transform duration-200 text-[8px] ${activeAccordionGroup === 'supply_chain' ? 'rotate-90' : ''}`}>▶</span>
              </button>
              {activeAccordionGroup === 'supply_chain' && (
                <div className="pl-3 space-y-1 animate-in fade-in slide-in-from-top-1 duration-150">
                  <button
                    onClick={() => setActiveTab('inventory')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium transition-all cursor-pointer ${
                      activeTab === 'inventory' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-850/30'
                    }`}
                  >
                    <span>Materials Registry</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('suppliers')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium transition-all cursor-pointer ${
                      activeTab === 'suppliers' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-850/30'
                    }`}
                  >
                    <span>Suppliers Profile</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('purchases')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium transition-all cursor-pointer ${
                      activeTab === 'purchases' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-850/30'
                    }`}
                  >
                    <span>Purchase Orders</span>
                  </button>
                </div>
              )}
            </div>

            {/* 4. SHOPFLOOR ASSETS Accordion Group */}
            <div className="space-y-1">
              <button
                onClick={() => setActiveAccordionGroup(activeAccordionGroup === 'shopfloor_assets' ? null : 'shopfloor_assets')}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider text-zinc-400 hover:text-white cursor-pointer transition-colors"
              >
                <span>⚙️ Shopfloor Assets</span>
                <span className={`transition-transform duration-200 text-[8px] ${activeAccordionGroup === 'shopfloor_assets' ? 'rotate-90' : ''}`}>▶</span>
              </button>
              {activeAccordionGroup === 'shopfloor_assets' && (
                <div className="pl-3 space-y-1 animate-in fade-in slide-in-from-top-1 duration-150">
                  <button
                    onClick={() => setActiveTab('production')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium transition-all cursor-pointer ${
                      activeTab === 'production' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-850/30'
                    }`}
                  >
                    <span>Production Orders</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('lines')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium transition-all cursor-pointer ${
                      activeTab === 'lines' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-850/30'
                    }`}
                  >
                    <span>Production Lines</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('defects')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium transition-all cursor-pointer ${
                      activeTab === 'defects' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-850/30'
                    }`}
                  >
                    <span>Defect Tracking</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('machines')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium transition-all cursor-pointer ${
                      activeTab === 'machines' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-850/30'
                    }`}
                  >
                    <span>Machine Management</span>
                  </button>
                </div>
              )}
            </div>

            {/* 5. ML DIAGNOSTICS Accordion Group */}
            <div className="space-y-1">
              <button
                onClick={() => setActiveAccordionGroup(activeAccordionGroup === 'ml_diagnostics' ? null : 'ml_diagnostics')}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider text-zinc-400 hover:text-white cursor-pointer transition-colors"
              >
                <span>🧠 ML Diagnostics</span>
                <span className={`transition-transform duration-200 text-[8px] ${activeAccordionGroup === 'ml_diagnostics' ? 'rotate-90' : ''}`}>▶</span>
              </button>
              {activeAccordionGroup === 'ml_diagnostics' && (
                <div className="pl-3 space-y-1 animate-in fade-in slide-in-from-top-1 duration-150">
                  <button
                    onClick={() => setActiveTab('ml-productivity')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium transition-all cursor-pointer ${
                      activeTab === 'ml-productivity' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-850/30'
                    }`}
                  >
                    <span>Productivity Prediction</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('diagnostics-analytics')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium transition-all cursor-pointer ${
                      activeTab === 'diagnostics-analytics' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-850/30'
                    }`}
                  >
                    <span>Diagnostics & Analytics</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('ml-demand')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium transition-all cursor-pointer ${
                      activeTab === 'ml-demand' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-850/30'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <span>Demand Forecast</span>
                      <span className="text-[8px] bg-amber-500/10 border border-amber-500/20 px-1 rounded text-amber-500 font-bold font-mono">SOON</span>
                    </span>
                  </button>
                  <button
                    onClick={() => setActiveTab('ml-defect')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium transition-all cursor-pointer ${
                      activeTab === 'ml-defect' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-850/30'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <span>Defect Prediction</span>
                      <span className="text-[8px] bg-amber-500/10 border border-amber-500/20 px-1 rounded text-amber-500 font-bold font-mono">SOON</span>
                    </span>
                  </button>
                  <button
                    onClick={() => setActiveTab('ml-attendance')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-xs font-medium transition-all cursor-pointer ${
                      activeTab === 'ml-attendance' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-850/30'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <span>Attendance Risk</span>
                      <span className="text-[8px] bg-amber-500/10 border border-amber-500/20 px-1 rounded text-amber-500 font-bold font-mono">SOON</span>
                    </span>
                  </button>
                </div>
              )}
            </div>

            {/* 6. AI Center Panel */}
            <div className="pt-2 seam-line">
              <button
                onClick={() => setIsAIChatOpen(true)}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-left text-xs font-semibold text-amber-400 hover:text-amber-350 hover:bg-amber-500/10 transition-colors cursor-pointer"
              >
                <span>🤖 Ask GarmentOS AI</span>
              </button>
            </div>
          </nav>
        </div>

        {/* User Card Profile Dropdown (Neat 280px setup) */}
        <div className="p-4 border-t border-zinc-800/40 bg-zinc-950/20 relative">
          <button
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="w-full flex items-center justify-between p-2.5 rounded-xl border border-zinc-850 hover:bg-zinc-850/30 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-violet-600 to-indigo-650 flex items-center justify-center font-bold text-white text-xs shadow-md">
                👤
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-bold text-white truncate">Vish</span>
                <span className="text-[10px] text-zinc-500 truncate capitalize">{userRole?.replace('_', ' ') || 'Manager'}</span>
              </div>
            </div>
            <span className="text-[9px] text-zinc-550">▼</span>
          </button>

          {/* Profile Dropdown Overlay Menu */}
          {isProfileOpen && (
            <div className="absolute bottom-20 left-4 right-4 bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-bottom-2 duration-150">
              <div className="px-3 py-2 border-b border-zinc-800">
                <span className="text-[10px] text-zinc-500 font-bold block">SIGNED IN AS</span>
                <span className="text-xs font-semibold text-zinc-300 truncate block">{userEmail}</span>
              </div>
              <div className="py-1 space-y-0.5 text-xs">
                <a href="#" className="flex items-center gap-2 px-3 py-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-850 transition-colors">
                  Profile Settings
                </a>
                <a href="#" className="flex items-center gap-2 px-3 py-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-850 transition-colors">
                  ERP Configurations
                </a>
              </div>
              <div className="border-t border-zinc-850 pt-1 mt-1">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3 py-2 text-rose-400 hover:text-rose-350 hover:bg-rose-500/10 rounded-lg text-xs font-semibold cursor-pointer text-left transition-colors"
                >
                  Log Out Settings
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top Header */}
        <header className="h-16 border-b border-zinc-800/40 bg-zinc-900/20 flex items-center justify-between px-8 sticky top-0 backdrop-blur-md z-10">
          {/* Breadcrumb Trail */}
          <div className="flex items-center gap-2 text-xs font-semibold text-zinc-450">
            <span className="text-zinc-550">GarmentOS</span>
            <span>/</span>
            <span className="text-zinc-400">
              {activeTab === 'dashboard' ? 'Analytics' : 
               ['workers', 'attendance', 'leaves', 'departments', 'designations'].includes(activeTab) ? 'Human Resources' : 
               ['production', 'lines', 'defects', 'machines'].includes(activeTab) ? 'Production' : 
               ['inventory', 'suppliers', 'purchases'].includes(activeTab) ? 'Inventory' : 'Analytics'}
            </span>
            <span>/</span>
            <span className="text-white">
              {activeTab === 'dashboard' ? 'Dashboard' : 
               activeTab === 'workers' ? 'Workers Registry' : 
               activeTab === 'attendance' ? 'Attendance Logs' : 
               activeTab === 'leaves' ? 'Leave Requests' : 
               activeTab === 'departments' ? 'Departments' : 
               activeTab === 'designations' ? 'Designations' : 
               activeTab === 'inventory' ? 'Materials Registry' : 
               activeTab === 'suppliers' ? 'Suppliers Profile' : 
               activeTab === 'purchases' ? 'Purchase Orders' : 
               activeTab === 'production' ? 'Production Orders' : 
               activeTab === 'lines' ? 'Production Lines' : 
               activeTab === 'defects' ? 'Defect Tracking' : 
               activeTab === 'machines' ? 'Machine Management' : 
               activeTab === 'reports' ? 'Historical Reports' : 'Reports'}
            </span>
          </div>

          {/* Middle Global Search Box */}
          <div className="relative max-w-xs w-full hidden md:block">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-zinc-500">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            </span>
            <input
              type="text"
              placeholder="Search anything... (Ctrl+K)"
              value={globalSearchQuery}
              onChange={(e) => setGlobalSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-zinc-950 border border-zinc-800/40 rounded-xl text-xs text-zinc-300 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 placeholder-zinc-500"
            />
          </div>

          {/* Right Header Icons */}
          <div className="flex items-center gap-4 relative">
            <span className="flex items-center gap-2 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1.5 rounded-full border border-emerald-500/15">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
              Live Sync
            </span>

            {/* Quick AI Trigger */}
            <button
              onClick={() => setIsAIChatOpen(true)}
              className="p-2 rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-emerald-450 cursor-pointer hover:bg-zinc-900 transition-colors"
              title="Ask GarmentOS AI"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>
            </button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                className="relative p-2 rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white cursor-pointer hover:bg-zinc-900 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
                {notificationsList.length > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-rose-500 rounded-full border border-zinc-950 animate-pulse"></span>
                )}
              </button>

              {/* Notifications Dropdown Popup */}
              {isNotificationsOpen && (
                <div className="absolute right-0 mt-3 w-80 rounded-2xl bg-zinc-900 border border-zinc-800 shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/40">
                    <span className="text-xs font-bold text-white uppercase tracking-wider">Real-time alerts</span>
                    <button
                      onClick={() => setNotificationsList([])}
                      className="text-[10px] text-zinc-500 hover:text-rose-450 cursor-pointer font-semibold"
                    >
                      Clear All
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-zinc-850">
                    {notificationsList.length === 0 ? (
                      <div className="p-6 text-center text-xs text-zinc-500">No active system alerts.</div>
                    ) : (
                      notificationsList.map((alert) => (
                        <div key={alert.id} className="p-3.5 hover:bg-zinc-850/30 transition-colors flex gap-2.5 text-xs text-zinc-300">
                          <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                            alert.type === 'error' ? 'bg-rose-500' : alert.type === 'warning' ? 'bg-amber-500' : 'bg-blue-500'
                          }`}></span>
                          <div className="flex-1 space-y-1">
                            <p className="m-0 leading-relaxed font-medium">{alert.message}</p>
                            <span className="text-[9px] text-zinc-550 block font-mono">{alert.created_at}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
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

        {/* ERP Dashboard Tab View */}
        {activeTab === 'dashboard' && (
          <div className="flex-1 p-8 space-y-6 max-w-7xl w-full mx-auto animate-in fade-in duration-200">
            {userRole === 'manager' && (
              <div className="space-y-6">
                
                {/* Needs Attention inline chips strip */}
                <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl shadow-md flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] bg-amber-500/10 border border-amber-500/20 text-amber-500 font-bold px-2 py-1 rounded font-mono uppercase tracking-wider">⚠️ Needs Attention</span>
                    <span className="text-xs text-zinc-400">
                      Live data from GarmentOS:
                    </span>
                    <span className="text-xs bg-zinc-950 px-2 py-1 rounded text-zinc-300 font-mono">
                      📉 {liveLowStock} critical stock items low
                    </span>
                    <span className="text-xs bg-zinc-950 px-2 py-1 rounded text-zinc-300 font-mono">
                      📅 {managerDashboardData.kpis.pending_leaves || 0} pending leaves
                    </span>
                  </div>

                  {/* Quick Action Button */}
                  <button
                    onClick={() => setActiveTab('diagnostics-analytics')}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-[10px] font-bold text-white rounded-lg shadow cursor-pointer transition-all active:scale-[0.98] uppercase tracking-wider"
                  >
                    View Analytics
                  </button>
                </div>

                {/* Hero Dashboard Block (Efficiency Gauge Left + Secondary stats Right) */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                  
                  {/* Left Hero Card: Efficiency Gauge */}
                  <div className="md:col-span-5 bg-gradient-to-br from-zinc-900 via-zinc-950 to-zinc-900 border border-zinc-800 p-6 rounded-2xl shadow-xl flex flex-col justify-between h-[180px]">
                    <div className="flex justify-between items-start">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 font-mono">Factory Efficiency</span>
                      <span className="text-[10px] text-zinc-400 font-bold bg-zinc-800 px-2 py-0.5 rounded-full font-mono">Recorded today</span>
                    </div>
                    <div className="my-1.5 flex items-baseline gap-2">
                      <span className="text-6xl font-bold tracking-tight text-white font-heading">{liveEfficiency}%</span>
                      <span className="text-xs text-zinc-500 block">Average Output</span>
                    </div>
                    <div className="seam-line pt-3 flex justify-between items-center text-xs">
                      <span className="text-zinc-500">Live Telemetry Status</span>
                        <span className="text-zinc-300 font-mono font-bold flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-zinc-500"></span> From database
                      </span>
                    </div>
                  </div>

                  {/* Right Compact Row of Stats */}
                  <div className="md:col-span-7 grid grid-cols-3 gap-4 h-[180px]">
                    
                    {/* Active Workers */}
                    <div className="bg-zinc-900/50 hover:bg-zinc-900 border border-zinc-850 p-5 rounded-2xl flex flex-col justify-between transition-colors shadow">
                      <div>
                        <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-500 block font-mono">Present Staff</span>
                        <span className="text-3xl font-bold text-white tracking-tight mt-2 block font-mono">{livePresent}</span>
                      </div>
                      <span className="text-[9px] text-zinc-500">Out of {liveWorkers} active</span>
                    </div>

                    {/* Low Stock count */}
                    <div className="bg-zinc-900/50 hover:bg-zinc-900 border border-zinc-850 p-5 rounded-2xl flex flex-col justify-between transition-colors shadow">
                      <div>
                        <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-500 block font-mono">Low Stock</span>
                        <span className="text-3xl font-bold text-amber-500 tracking-tight mt-2 block font-mono">{liveLowStock}</span>
                      </div>
                      <span className="text-[9px] text-zinc-500">Requires reorder</span>
                    </div>

                    {/* Pending Leaves */}
                    <div className="bg-zinc-900/50 hover:bg-zinc-900 border border-zinc-850 p-5 rounded-2xl flex flex-col justify-between transition-colors shadow">
                      <div>
                        <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-500 block font-mono">Pending Leaves</span>
                        <span className="text-3xl font-bold text-blue-400 tracking-tight mt-2 block font-mono">{managerDashboardData.kpis.pending_leaves || 0}</span>
                      </div>
                      <span className="text-[9px] text-zinc-500">Requires action</span>
                    </div>

                  </div>

                </div>

                <div className="seam-line pt-2"></div>

                {/* Manager Dashboard Graphics Grid */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                  
                  {/* Units YTD Line Trend chart - Span 5 */}
                  <div className="md:col-span-5 bg-zinc-900/40 border border-zinc-850 p-5 rounded-2xl space-y-4">
                    <div className="space-y-1">
                      <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider m-0 font-mono">Units YTD Overview</h3>
                      <div className="flex items-baseline gap-2">
                        <span className="text-xl font-bold text-white font-mono">{(managerDashboardData.kpis.ytd_completed || 0).toLocaleString()}</span>
                        <span className="text-[9px] text-zinc-500">Target: {(managerDashboardData.kpis.ytd_target || 0).toLocaleString()}</span>
                      </div>
                    </div>
                    {/* SVG Line chart representing production achievement vs target */}
                    <div className="h-36 flex items-end justify-center relative">
                      {managerDashboardData.charts.production_trend.length > 0 ? (
                        <svg className="w-full h-full" viewBox="0 0 300 150" preserveAspectRatio="none">
                          <polyline
                            points={managerDashboardData.charts.production_trend.map((point: any, index: number, values: any[]) => {
                              const max = Math.max(...values.map((value) => value.qty), 1)
                              const x = 10 + (index * 280) / Math.max(values.length - 1, 1)
                              const y = 135 - (point.qty / max) * 110
                              return `${x},${y}`
                            }).join(' ')}
                            fill="none" stroke="#f59e0b" strokeWidth="2.5"
                          />
                        </svg>
                      ) : (
                        <div className="h-full flex items-center justify-center text-xs text-zinc-500">No production entries recorded yet.</div>
                      )}
                      <div className="absolute bottom-2 left-2 flex gap-4 text-[9px] text-zinc-500 font-mono">
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-blue-600 block"></span>Target</span>
                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-amber-500 block"></span>Achievement</span>
                      </div>
                    </div>
                  </div>

                  {/* Realtime Department Info list - Span 7 */}
                  <div className="md:col-span-7 bg-zinc-900/40 border border-zinc-850 p-5 rounded-2xl space-y-4">
                    <div className="flex justify-between items-center">
                      <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider m-0 font-mono">Realtime Department Overview</h3>
                      <span className="text-[10px] text-zinc-400 bg-zinc-800 px-2 py-0.5 rounded font-mono font-bold">Today's attendance</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      {managerDashboardData.charts.department_attendance.length > 0 ? managerDashboardData.charts.department_attendance.map((department: any) => (
                        <div key={department.department} className="bg-zinc-950 p-3 rounded-xl border border-zinc-850">
                          <span className="text-zinc-500 block text-[9px] uppercase tracking-wider font-mono">{department.department}</span>
                          <span className="font-semibold text-white mt-1 block font-mono">Present: {department.present_count} / {department.total_workers}</span>
                          <span className="text-zinc-500 text-[10px]">Absent: {department.absent_count}</span>
                        </div>
                      )) : (
                        <div className="col-span-2 py-6 text-center text-zinc-500">No department attendance recorded today.</div>
                      )}
                    </div>
                  </div>

                </div>

                {/* Additional graphics row (empty state collapse) */}
                <div className="bg-zinc-900/20 border border-zinc-850 p-6 rounded-2xl text-center flex flex-col items-center justify-center min-h-[140px]">
                  <span className="text-lg">📋</span>
                  <h4 className="text-xs font-bold text-zinc-350 uppercase tracking-wider mt-2 font-mono">Operations Log</h4>
                  <p className="text-[10px] text-zinc-500 max-w-sm mt-1 leading-relaxed">
                    {managerDashboardData.incidents.length > 0 ? `${managerDashboardData.incidents.length} recent operational incident(s) recorded.` : 'No incidents recorded in the latest database response.'}
                  </p>
                </div>

              </div>
            )}

            {/* 2. HR OFFICER DASHBOARD VIEW */}
            {userRole === 'hr_officer' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex justify-between items-center">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Total Staff</span>
                      <span className="text-2xl font-bold text-white block mt-1">{hrDashboardData.total_workers}</span>
                    </div>
                    <div className="p-3 rounded-lg bg-violet-600/10 text-violet-400 border border-violet-500/10">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                    </div>
                  </div>

                  <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex justify-between items-center">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Present Today</span>
                      <span className="text-2xl font-bold text-emerald-500 block mt-1">{hrDashboardData.present_today}</span>
                    </div>
                    <div className="p-3 rounded-lg bg-emerald-600/10 text-emerald-400 border border-emerald-500/10">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4" /></svg>
                    </div>
                  </div>

                  <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex justify-between items-center">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Today Absent</span>
                      <span className="text-2xl font-bold text-rose-500 block mt-1">{hrDashboardData.absent_today}</span>
                    </div>
                    <div className="p-3 rounded-lg bg-rose-600/10 text-rose-450 border border-rose-500/10">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                    </div>
                  </div>

                  <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex justify-between items-center">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Leaves Approved / Pending</span>
                      <span className="text-2xl font-bold text-violet-400 block mt-1">{hrDashboardData.leaves_approved} / {hrDashboardData.leaves_pending}</span>
                    </div>
                    <div className="p-3 rounded-lg bg-violet-600/10 text-violet-400 border border-violet-500/10">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                    </div>
                  </div>
                </div>

                {/* HR department counts */}
                <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl space-y-4">
                  <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider m-0">Department Personnel Strength</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                    {hrDashboardData.department_distribution?.map((d: any, idx: number) => (
                      <div key={idx} className="bg-zinc-950 p-4 rounded-xl border border-zinc-850 flex justify-between items-center">
                        <span className="text-zinc-400 font-semibold">{d.department}</span>
                        <span className="text-white font-bold">{d.count} staff</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 3. STORE KEEPER DASHBOARD VIEW */}
            {userRole === 'store_keeper' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex justify-between items-center">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Total Items</span>
                      <span className="text-2xl font-bold text-white block mt-1">{storekeeperDashboardData.total_items}</span>
                    </div>
                    <div className="p-3 rounded-lg bg-violet-600/10 text-violet-400 border border-violet-500/10">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
                    </div>
                  </div>

                  <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex justify-between items-center">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Low Stock Items</span>
                      <span className="text-2xl font-bold text-rose-500 block mt-1">{storekeeperDashboardData.low_stock_count}</span>
                    </div>
                    <div className="p-3 rounded-lg bg-rose-600/10 text-rose-450 border border-rose-500/10">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    </div>
                  </div>

                  <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex justify-between items-center">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Valuation</span>
                      <span className="text-2xl font-bold text-emerald-500 block mt-1">${storekeeperDashboardData.total_valuation?.toLocaleString()}</span>
                    </div>
                    <div className="p-3 rounded-lg bg-emerald-600/10 text-emerald-400 border border-emerald-500/10">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    </div>
                  </div>

                  <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex justify-between items-center">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Pending Purchases</span>
                      <span className="text-2xl font-bold text-violet-400 block mt-1">{storekeeperDashboardData.pending_purchases_count}</span>
                    </div>
                    <div className="p-3 rounded-lg bg-violet-600/10 text-violet-400 border border-violet-500/10">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2" /></svg>
                    </div>
                  </div>
                </div>

                {/* Low Stock list table */}
                <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl space-y-3">
                  <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider m-0">Critical Low Stock Reorder Alerts</h3>
                  <div className="overflow-x-auto text-xs text-zinc-400">
                    <table className="w-full text-left">
                      <thead className="bg-zinc-950 text-zinc-500 font-bold uppercase border-b border-zinc-800">
                        <tr>
                          <th className="px-4 py-2">Item Code</th>
                          <th className="px-4 py-2">Item Name</th>
                          <th className="px-4 py-2 text-right">Current Stock</th>
                          <th className="px-4 py-2 text-right">Minimum Level</th>
                          <th className="px-4 py-2">Warehouse</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-850 bg-zinc-950/20">
                        {storekeeperDashboardData.low_stock_items?.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-4 py-6 text-center text-zinc-500">All materials are fully stocked.</td>
                          </tr>
                        ) : (
                          storekeeperDashboardData.low_stock_items?.map((item: any, idx: number) => (
                            <tr key={idx} className="hover:bg-zinc-850/10">
                              <td className="px-4 py-2.5 font-mono font-bold text-zinc-300">{item.item_code}</td>
                              <td className="px-4 py-2.5 font-semibold text-white">{item.item_name}</td>
                              <td className="px-4 py-2.5 text-right font-mono text-rose-455 font-bold">{item.current_stock} {item.unit}</td>
                              <td className="px-4 py-2.5 text-right font-mono text-zinc-450">{item.minimum_stock} {item.unit}</td>
                              <td className="px-4 py-2.5">{item.warehouse}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 4. SUPERVISOR DASHBOARD VIEW */}
            {userRole === 'supervisor' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex justify-between items-center">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Active lines</span>
                      <span className="text-2xl font-bold text-white block mt-1">{supervisorDashboardData.active_lines_count}</span>
                    </div>
                    <div className="p-3 rounded-lg bg-violet-600/10 text-violet-400 border border-violet-500/10">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" /></svg>
                    </div>
                  </div>

                  <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex justify-between items-center">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Today Output</span>
                      <span className="text-2xl font-bold text-emerald-500 block mt-1">{supervisorDashboardData.today_completed} / {supervisorDashboardData.today_target}</span>
                    </div>
                    <div className="p-3 rounded-lg bg-emerald-600/10 text-emerald-400 border border-emerald-500/10">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4" /></svg>
                    </div>
                  </div>

                  <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex justify-between items-center">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Average Efficiency</span>
                      <span className="text-2xl font-bold text-violet-400 block mt-1">{supervisorDashboardData.average_efficiency}%</span>
                    </div>
                    <div className="p-3 rounded-lg bg-violet-600/10 text-violet-400 border border-violet-500/10">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                    </div>
                  </div>

                  <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex justify-between items-center">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Downed Machines</span>
                      <span className="text-2xl font-bold text-rose-500 block mt-1">{supervisorDashboardData.downed_machines_count}</span>
                    </div>
                    <div className="p-3 rounded-lg bg-rose-600/10 text-rose-450 border border-rose-500/10">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4" /></svg>
                    </div>
                  </div>
                </div>

                {/* Downed Machines list table */}
                <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl space-y-3">
                  <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider m-0">Active Downed Machinery Alert</h3>
                  <div className="overflow-x-auto text-xs text-zinc-400">
                    <table className="w-full text-left">
                      <thead className="bg-zinc-950 text-zinc-500 font-bold uppercase border-b border-zinc-800">
                        <tr>
                          <th className="px-4 py-2">Machine Code</th>
                          <th className="px-4 py-2">Machine Model</th>
                          <th className="px-4 py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-850 bg-zinc-950/20">
                        {supervisorDashboardData.downed_machines_list?.length === 0 ? (
                          <tr>
                            <td colSpan={3} className="px-4 py-6 text-center text-zinc-500">All sewing machines are active and running.</td>
                          </tr>
                        ) : (
                          supervisorDashboardData.downed_machines_list?.map((mach: any, idx: number) => (
                            <tr key={idx} className="hover:bg-zinc-850/10">
                              <td className="px-4 py-2.5 font-mono font-bold text-rose-450">{mach.machine_code}</td>
                              <td className="px-4 py-2.5 font-semibold text-white">{mach.machine_name}</td>
                              <td className="px-4 py-2.5">
                                <span className="px-2 py-0.5 rounded text-[10px] bg-rose-500/10 border border-rose-500/20 text-rose-400 font-bold uppercase">{mach.status}</span>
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
          </div>
        )}

        {/* Historical CSV Reports Download Tab View */}
        {activeTab === 'reports' && (
          <div className="flex-1 p-8 space-y-6 max-w-4xl w-full mx-auto animate-in fade-in duration-200">
            <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-6 shadow-2xl">
              <div className="flex flex-col space-y-1.5 border-b border-zinc-800 pb-3">
                <h3 className="text-base font-bold text-white m-0">Download Factory Historical CSV Ledgers</h3>
                <span className="text-xs text-zinc-500">Directly download clean spreadsheet-ready data formats of factory databases.</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* 1. Production report download */}
                <div className="bg-zinc-950 border border-zinc-850 p-5 rounded-xl flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="w-10 h-10 rounded-xl bg-violet-600/15 text-violet-400 flex items-center justify-center font-bold">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                    </div>
                    <h4 className="text-sm font-bold text-white m-0">Production Progress Log</h4>
                    <p className="text-[11px] text-zinc-450 leading-relaxed m-0">
                      Export comprehensive history of daily line targets, output completion rates, and calculated sewing efficiency.
                    </p>
                  </div>
                  <button
                    onClick={() => handleDownloadReport('production')}
                    className="w-full py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-xs text-white rounded-lg cursor-pointer transition-all active:scale-[0.98]"
                  >
                    Download CSV
                  </button>
                </div>

                {/* 2. Attendance report download */}
                <div className="bg-zinc-950 border border-zinc-850 p-5 rounded-xl flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="w-10 h-10 rounded-xl bg-emerald-600/15 text-emerald-400 flex items-center justify-center font-bold">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                    </div>
                    <h4 className="text-sm font-bold text-white m-0">Worker Attendance Log</h4>
                    <p className="text-[11px] text-zinc-450 leading-relaxed m-0">
                      Export full personnel sheets including employee number, check-in time stamps, and shift status indicators.
                    </p>
                  </div>
                  <button
                    onClick={() => handleDownloadReport('attendance')}
                    className="w-full py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-xs text-white rounded-lg cursor-pointer transition-all active:scale-[0.98]"
                  >
                    Download CSV
                  </button>
                </div>

                {/* 3. Inventory stock download */}
                <div className="bg-zinc-950 border border-zinc-850 p-5 rounded-xl flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="w-10 h-10 rounded-xl bg-amber-600/15 text-amber-400 flex items-center justify-center font-bold">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4" /></svg>
                    </div>
                    <h4 className="text-sm font-bold text-white m-0">Inventory Stock Ledger</h4>
                    <p className="text-[11px] text-zinc-450 leading-relaxed m-0">
                      Export catalog of raw materials, current stock availability, warehouses, minimum reorder thresholds, and unit values.
                    </p>
                  </div>
                  <button
                    onClick={() => handleDownloadReport('inventory')}
                    className="w-full py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-xs text-white rounded-lg cursor-pointer transition-all active:scale-[0.98]"
                  >
                    Download CSV
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'ml-productivity' && (
          <ProductivityPrediction
            productionLines={productionLinesList}
            productionOrders={productionOrders}
            userEmail={userEmail || 'manager@garmentos.com'}
          />
        )}

        {activeTab === 'diagnostics-analytics' && (
          <AnalyticsDashboard />
        )}


        {(activeTab === 'ml-demand' || activeTab === 'ml-defect' || activeTab === 'ml-attendance') && (
          <div className="flex-1 p-8 flex flex-col items-center justify-center text-center max-w-lg mx-auto h-[60vh] space-y-4">
            <div className="w-16 h-16 rounded-full bg-violet-600/10 border border-violet-500/20 text-violet-400 flex items-center justify-center text-2xl animate-pulse">
              ⚙️
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-white uppercase tracking-wider">
                {activeTab === 'ml-demand' ? 'Demand Forecast Model' : activeTab === 'ml-defect' ? 'Defect Prediction Model' : 'Attendance Risk Model'}
              </h3>
              <p className="text-xs text-zinc-500 leading-relaxed">
                This predictive model is currently undergoing validation with historical datasets.
                Once model training meets the threshold accuracy of &gt;88%, the operations console will activate.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('ml-productivity')}
              className="px-4 py-2 border border-zinc-700 hover:bg-zinc-800 text-xs font-semibold text-zinc-350 hover:text-white rounded-lg transition-colors cursor-pointer"
            >
              Go to Productivity Prediction
            </button>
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
                      attachment: '',
                      request_source: 'Email'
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

        {/* Payroll Tab View */}
        {activeTab === 'payroll' && (
          <div className="flex-1 p-8 space-y-6 max-w-7xl w-full mx-auto animate-in fade-in duration-200">
            {/* Error Alert */}
            {payrollError && (
              <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-start gap-3 text-rose-400 text-sm">
                <svg className="w-5 h-5 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                <div>
                  <span className="font-semibold block">Error Fetching Payroll Records</span>
                  <span>{payrollError}</span>
                  <button onClick={fetchPayrolls} className="underline block mt-2 text-rose-300 hover:text-white transition-colors">
                    Try Reconnecting
                  </button>
                </div>
              </div>
            )}

            {/* Quick Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Total Basic Salary</span>
                  <span className="text-2xl font-bold text-white tracking-tight font-mono">
                    ${payrollList.reduce((acc, p) => acc + (parseFloat(p.basic) || 0), 0).toFixed(2)}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-violet-500/10 text-violet-400 border border-violet-500/10">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
              </div>

              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">EPF/ETF Contributions</span>
                  <span className="text-2xl font-bold text-white tracking-tight font-mono">
                    ${payrollList.reduce((acc, p) => acc + (parseFloat(p.epf_employer) || 0) + (parseFloat(p.etf) || 0), 0).toFixed(2)}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/10">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 002 2h2a2 2 0 002-2z" /></svg>
                </div>
              </div>

              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Total Net Payable</span>
                  <span className="text-2xl font-bold text-emerald-400 tracking-tight font-mono">
                    ${payrollList.reduce((acc, p) => acc + (parseFloat(p.net) || 0), 0).toFixed(2)}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/10">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                </div>
              </div>

              <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl flex items-center justify-between relative overflow-hidden group">
                <div className="space-y-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500 block">Payroll Records</span>
                  <span className="text-2xl font-bold text-white tracking-tight">{payrollList.length}</span>
                </div>
                <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/10">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                </div>
              </div>
            </div>

            {/* Filter and Action Header */}
            <div className="bg-zinc-900/50 border border-zinc-850 p-4 rounded-2xl flex flex-wrap gap-4 items-center justify-between">
              <div className="flex items-center gap-3 flex-wrap">
                <div>
                  <input
                    type="month"
                    value={payrollMonthFilter}
                    onChange={(e) => setPayrollMonthFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-violet-500"
                  />
                </div>
                <div>
                  <select
                    value={payrollStatusFilter}
                    onChange={(e) => setPayrollStatusFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-violet-500"
                  >
                    <option value="">All Statuses</option>
                    <option value="draft">Draft / Pending</option>
                    <option value="approved">Approved</option>
                    <option value="paid">Paid / Disbursed</option>
                  </select>
                </div>
                {(payrollMonthFilter || payrollStatusFilter) && (
                  <button
                    onClick={() => {
                      setPayrollMonthFilter('')
                      setPayrollStatusFilter('')
                    }}
                    className="text-xs text-zinc-400 hover:text-white underline cursor-pointer"
                  >
                    Clear Filters
                  </button>
                )}
              </div>

              {(userRole === 'manager' || userRole === 'hr_officer') && (
                <button
                  onClick={() => {
                    setPayrollForm({
                      worker_id: workers[0]?.worker_id?.toString() || '',
                      month: new Date().toISOString().substring(0, 7),
                      basic: workers[0]?.salary?.toString() || '0.00',
                      incentive: '0.00',
                      overtime_pay: '0.00',
                      status: 'draft'
                    })
                    setPayrollSubmitError(null)
                    setIsAddPayrollOpen(true)
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-xs font-semibold text-white rounded-lg shadow-lg cursor-pointer transition-all active:scale-[0.98]"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                  Generate Payroll Slip
                </button>
              )}
            </div>

            {/* Payroll Data Table */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs text-zinc-400">
                  <thead className="bg-zinc-950 text-[10px] font-bold uppercase tracking-wider text-zinc-500 border-b border-zinc-800">
                    <tr>
                      <th className="px-6 py-4">Employee Details</th>
                      <th className="px-6 py-4">Month</th>
                      <th className="px-6 py-4">Basic Pay</th>
                      <th className="px-6 py-4">OT Pay</th>
                      <th className="px-6 py-4">Incentives</th>
                      <th className="px-6 py-4 text-center">EPF (Emp/Empr) & ETF</th>
                      <th className="px-6 py-4">Gross Salary</th>
                      <th className="px-6 py-4">Net Salary</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-850">
                    {payrollLoading ? (
                      <tr>
                        <td colSpan={10} className="px-6 py-12 text-center text-zinc-500">
                          <div className="flex items-center justify-center gap-2">
                            <div className="w-4 h-4 rounded-full border-2 border-t-transparent border-violet-500 animate-spin" />
                            Loading payroll sheets...
                          </div>
                        </td>
                      </tr>
                    ) : payrollList.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="px-6 py-12 text-center text-zinc-500">
                          No payroll slips generated for this period.
                        </td>
                      </tr>
                    ) : (
                      payrollList.map((p) => (
                        <tr key={p.id} className="hover:bg-zinc-850/20 transition-colors">
                          <td className="px-6 py-4">
                            <div className="font-semibold text-zinc-200">
                              {p.worker?.first_name} {p.worker?.last_name}
                            </div>
                            <div className="text-[10px] text-zinc-500">
                              {p.worker?.employee_no} • {p.worker?.designation}
                            </div>
                          </td>
                          <td className="px-6 py-4 font-mono font-medium text-zinc-300">{p.month}</td>
                          <td className="px-6 py-4 font-mono text-zinc-300">${parseFloat(p.basic).toFixed(2)}</td>
                          <td className="px-6 py-4 font-mono text-zinc-300">${parseFloat(p.overtime_pay).toFixed(2)}</td>
                          <td className="px-6 py-4 font-mono text-zinc-300">${parseFloat(p.incentive).toFixed(2)}</td>
                          <td className="px-6 py-4 text-center font-mono">
                            <div className="text-[10px] text-zinc-400">
                              EPF: ${parseFloat(p.epf_employee).toFixed(2)} / ${parseFloat(p.epf_employer).toFixed(2)}
                            </div>
                            <div className="text-[9px] text-zinc-500">
                              ETF: ${parseFloat(p.etf).toFixed(2)}
                            </div>
                          </td>
                          <td className="px-6 py-4 font-mono font-semibold text-zinc-200">${parseFloat(p.gross).toFixed(2)}</td>
                          <td className="px-6 py-4 font-mono font-bold text-emerald-400">${parseFloat(p.net).toFixed(2)}</td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full uppercase ${
                              p.status === 'paid' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' :
                              p.status === 'approved' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' :
                              'bg-zinc-800 text-zinc-400 border border-zinc-700'
                            }`}>
                              {p.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {p.status === 'draft' && (userRole === 'manager' || userRole === 'hr_officer') && (
                                <button
                                  onClick={() => handlePayrollStatusChange(p.id, 'approved')}
                                  className="px-2 py-1 bg-zinc-800 hover:bg-zinc-750 text-[10px] font-semibold text-zinc-300 hover:text-white rounded border border-zinc-700 cursor-pointer"
                                >
                                  Approve
                                </button>
                              )}
                              {p.status === 'approved' && (userRole === 'manager' || userRole === 'hr_officer') && (
                                <button
                                  onClick={() => handlePayrollStatusChange(p.id, 'paid')}
                                  className="px-2 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-[10px] font-semibold text-emerald-400 rounded border border-emerald-500/20 cursor-pointer"
                                >
                                  Disburse / Pay
                                </button>
                              )}
                              {(userRole === 'manager' || userRole === 'hr_officer') && (
                                <button
                                  onClick={() => handlePayrollDelete(p.id)}
                                  className="p-1 text-zinc-500 hover:text-rose-400 transition-colors cursor-pointer"
                                  title="Delete Record"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                </button>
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

            {/* Generate Payroll Modal */}
            {isAddPayrollOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
                  <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
                    <h2 className="text-lg font-bold text-white m-0">Generate Salary Sheet</h2>
                    <button onClick={() => setIsAddPayrollOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </div>

                  <form onSubmit={handlePayrollSubmit}>
                    <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                      {payrollSubmitError && (
                        <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-lg font-medium">
                          {payrollSubmitError}
                        </div>
                      )}

                      <div>
                        <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Select Worker *</label>
                        <select
                          value={payrollForm.worker_id}
                          onChange={(e) => {
                            const wId = e.target.value
                            const wObj = workers.find(w => w.worker_id.toString() === wId)
                            setPayrollForm({
                              ...payrollForm,
                              worker_id: wId,
                              basic: wObj ? wObj.salary.toString() : '0.00'
                            })
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                          required
                        >
                          <option value="" disabled>-- Select Worker --</option>
                          {workers.map(w => (
                            <option key={w.worker_id} value={w.worker_id}>
                              {w.first_name} {w.last_name} ({w.employee_no})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Month *</label>
                          <input
                            type="month"
                            value={payrollForm.month}
                            onChange={(e) => setPayrollForm({ ...payrollForm, month: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Basic Salary *</label>
                          <input
                            type="number"
                            step="0.01"
                            value={payrollForm.basic}
                            onChange={(e) => setPayrollForm({ ...payrollForm, basic: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                            required
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Overtime Pay (OT)</label>
                          <input
                            type="number"
                            step="0.01"
                            value={payrollForm.overtime_pay}
                            onChange={(e) => setPayrollForm({ ...payrollForm, overtime_pay: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Incentives / Bonuses</label>
                          <input
                            type="number"
                            step="0.01"
                            value={payrollForm.incentive}
                            onChange={(e) => setPayrollForm({ ...payrollForm, incentive: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Status</label>
                        <select
                          value={payrollForm.status}
                          onChange={(e) => setPayrollForm({ ...payrollForm, status: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                        >
                          <option value="draft">Draft / Pending</option>
                          <option value="approved">Approved</option>
                          <option value="paid">Paid</option>
                        </select>
                      </div>
                    </div>

                    <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
                      <button
                        type="button"
                        onClick={() => setIsAddPayrollOpen(false)}
                        className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={payrollSubmitting}
                        className="px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-sm text-white rounded-xl shadow-lg transition-all flex items-center gap-1.5 disabled:opacity-50"
                      >
                        {payrollSubmitting ? (
                          <>
                            <div className="w-3.5 h-3.5 border-2 border-t-transparent border-white rounded-full animate-spin" />
                            Calculating...
                          </>
                        ) : 'Save Sheet'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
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

        {/* Suppliers Tab View */}
        {activeTab === 'suppliers' && (
          <div className="flex-1 p-8 space-y-6 max-w-7xl w-full mx-auto animate-in fade-in duration-200">
            {/* Quick Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Total Suppliers</span>
                <span className="text-2xl font-bold text-white mt-1">{suppliersList.length}</span>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Active Suppliers</span>
                <span className="text-2xl font-bold text-emerald-500 mt-1">
                  {suppliersList.filter(s => s.is_active).length}
                </span>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Inactive Suppliers</span>
                <span className="text-2xl font-bold text-rose-500 mt-1">
                  {suppliersList.filter(s => !s.is_active).length}
                </span>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Top Rated Rating</span>
                <span className="text-2xl font-bold text-violet-400 mt-1">
                  {suppliersList.length > 0
                    ? `${Math.max(...suppliersList.map(s => s.rating || 0)).toFixed(1)} / 5`
                    : 'N/A'}
                </span>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Average Rating</span>
                <span className="text-2xl font-bold text-amber-500 mt-1">
                  {suppliersList.length > 0
                    ? `${(suppliersList.reduce((acc, curr) => acc + (curr.rating || 0), 0) / suppliersList.length).toFixed(1)} / 5`
                    : 'N/A'}
                </span>
              </div>
            </div>

            {/* Toolbar */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-zinc-900 p-4 rounded-xl border border-zinc-800">
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="relative">
                  <svg className="w-4 h-4 text-zinc-500 absolute left-3 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  <input
                    type="text"
                    placeholder="Search Code, Name, Email..."
                    value={suppliersSearch}
                    onChange={(e) => setSuppliersSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 rounded-lg bg-zinc-950 border border-zinc-850 text-xs text-zinc-200 focus:outline-none focus:border-violet-500 placeholder-zinc-650"
                  />
                </div>

                <select
                  value={suppliersStatusFilter}
                  onChange={(e) => setSuppliersStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-850 text-xs text-zinc-300 focus:outline-none focus:border-violet-500"
                >
                  <option value="">All Statuses</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>

                <select
                  value={suppliersCountryFilter}
                  onChange={(e) => setSuppliersCountryFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-850 text-xs text-zinc-300 focus:outline-none focus:border-violet-500"
                >
                  <option value="">All Countries</option>
                  {Array.from(new Set(suppliersList.map(s => s.country).filter(Boolean))).map(country => (
                    <option key={country} value={country}>{country}</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-2">
                {userRole !== 'hr_officer' && userRole !== 'supervisor' && (
                  <button
                    onClick={() => {
                      setSupplierForm({
                        supplier_code: `SUP${(suppliersList.length + 1).toString().padStart(3, '0')}`,
                        company_name: '',
                        contact_person: '',
                        phone: '',
                        telephone: '',
                        email: '',
                        address: '',
                        city: '',
                        country: '',
                        tax_number: '',
                        payment_terms: '30 Days',
                        currency: 'USD',
                        notes: ''
                      })
                      setSupplierSubmitError(null)
                      setIsAddSupplierOpen(true)
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-xs font-semibold text-white rounded-lg shadow-lg cursor-pointer transition-all active:scale-[0.98]"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                    Add Supplier
                  </button>
                )}
              </div>
            </div>

            {/* Suppliers Table */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs text-zinc-400">
                  <thead className="bg-zinc-950 text-[10px] font-bold uppercase tracking-wider text-zinc-500 border-b border-zinc-800">
                    <tr>
                      <th className="px-6 py-4">Supplier Code</th>
                      <th className="px-6 py-4">Company Name</th>
                      <th className="px-6 py-4">Contact Person</th>
                      <th className="px-6 py-4">Phone / Mob</th>
                      <th className="px-6 py-4">Email Address</th>
                      <th className="px-6 py-4">Country</th>
                      <th className="px-6 py-4 text-center">Score / Rating</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-850 text-[13px] text-zinc-300">
                    {suppliersLoading ? (
                      <tr>
                        <td colSpan={9} className="px-6 py-12 text-center text-zinc-500">
                          <span className="inline-block w-5 h-5 border-2 border-violet-500 border-t-transparent rounded-full animate-spin mr-3 align-middle"></span>
                          Loading suppliers...
                        </td>
                      </tr>
                    ) : suppliersList.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-6 py-12 text-center text-zinc-500">
                          No suppliers registered.
                        </td>
                      </tr>
                    ) : (
                      suppliersList.map((supplier) => (
                        <tr key={supplier.id} className="hover:bg-zinc-850/20 transition-colors">
                          <td className="px-6 py-4 font-mono font-bold text-zinc-400">{supplier.supplier_code}</td>
                          <td className="px-6 py-4 text-white font-semibold">{supplier.company_name}</td>
                          <td className="px-6 py-4">{supplier.contact_person || '-'}</td>
                          <td className="px-6 py-4 font-mono text-zinc-400">
                            {supplier.phone || supplier.telephone || '-'}
                          </td>
                          <td className="px-6 py-4">{supplier.email || '-'}</td>
                          <td className="px-6 py-4">{supplier.country || '-'}</td>
                          <td className="px-6 py-4 text-center">
                            <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                              (supplier.rating || 0) >= 4.5
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : (supplier.rating || 0) >= 3.5
                                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            }`}>
                              ★ {supplier.rating ? supplier.rating.toFixed(1) : '0.0'}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                              supplier.is_active
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25'
                                : 'bg-rose-500/10 text-rose-400 border border-rose-500/25'
                            }`}>
                              {supplier.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={async () => {
                                  setSelectedSupplierId(supplier.id)
                                  setSelectedSupplier(supplier)
                                  setIsSupplierProfileOpen(true)
                                }}
                                className="p-1 text-zinc-450 hover:text-white hover:bg-zinc-800 rounded-lg cursor-pointer transition-colors"
                                title="View Supplier Profile"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                              </button>

                              {userRole === 'manager' && (
                                <button
                                  onClick={() => {
                                    setSelectedSupplierId(supplier.id)
                                    setRatingForm({
                                      rating_quality: supplier.rating_quality || 5,
                                      rating_speed: supplier.rating_speed || 5,
                                      rating_communication: supplier.rating_communication || 5,
                                      rating_pricing: supplier.rating_pricing || 5,
                                      rating_packaging: supplier.rating_packaging || 5
                                    })
                                    setSupplierSubmitError(null)
                                    setIsRateSupplierOpen(true)
                                  }}
                                  className="p-1 text-amber-500/80 hover:text-amber-400 hover:bg-amber-500/10 rounded-lg cursor-pointer transition-colors"
                                  title="Rate Supplier"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.907c.961 0 1.371 1.24.588 1.81l-3.97 2.887a1 1 0 00-.364 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.971-2.887a1 1 0 00-1.175 0l-3.97 2.887c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.364-1.118L2.49 11.23c-.783-.57-.373-1.81.587-1.81h4.907a1 1 0 00.95-.69l1.519-4.674z" /></svg>
                                </button>
                              )}

                              {userRole !== 'hr_officer' && userRole !== 'supervisor' && (
                                <button
                                  onClick={() => {
                                    setSelectedSupplierId(supplier.id)
                                    setSupplierForm({
                                      supplier_code: supplier.supplier_code,
                                      company_name: supplier.company_name,
                                      contact_person: supplier.contact_person || '',
                                      phone: supplier.phone || '',
                                      telephone: supplier.telephone || '',
                                      email: supplier.email || '',
                                      address: supplier.address || '',
                                      city: supplier.city || '',
                                      country: supplier.country || '',
                                      tax_number: supplier.tax_number || '',
                                      payment_terms: supplier.payment_terms || '30 Days',
                                      currency: supplier.currency || 'USD',
                                      notes: supplier.notes || ''
                                    })
                                    setSupplierSubmitError(null)
                                    setIsEditSupplierOpen(true)
                                  }}
                                  className="p-1 text-zinc-450 hover:text-white hover:bg-zinc-800 rounded-lg cursor-pointer transition-colors"
                                  title="Edit Supplier Details"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                                </button>
                              )}

                              {userRole === 'manager' && supplier.is_active && (
                                <button
                                  onClick={() => handleSupplierDelete(supplier.id)}
                                  className="p-1 text-zinc-550 hover:text-rose-450 hover:bg-rose-500/10 rounded-lg cursor-pointer transition-colors"
                                  title="Deactivate Supplier"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                </button>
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

        {/* Purchases Tab View */}
        {activeTab === 'purchases' && (
          <div className="flex-1 p-8 space-y-6 max-w-7xl w-full mx-auto animate-in fade-in duration-200">
            {/* Quick Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Pending Orders</span>
                <span className="text-2xl font-bold text-amber-500 mt-1">{purchaseDashboard.pending_orders}</span>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Completed Orders</span>
                <span className="text-2xl font-bold text-emerald-500 mt-1">{purchaseDashboard.completed_orders}</span>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Cancelled Orders</span>
                <span className="text-2xl font-bold text-zinc-500 mt-1">{purchaseDashboard.cancelled_orders}</span>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Purchases (Today)</span>
                <span className="text-2xl font-bold text-violet-400 mt-1">${purchaseDashboard.today_purchases.toLocaleString()}</span>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Purchases (Month)</span>
                <span className="text-2xl font-bold text-emerald-400 mt-1">${purchaseDashboard.monthly_purchases.toLocaleString()}</span>
              </div>
            </div>

            {/* Toolbar */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-zinc-900 p-4 rounded-xl border border-zinc-800">
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="relative">
                  <svg className="w-4 h-4 text-zinc-500 absolute left-3 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  <input
                    type="text"
                    placeholder="Search PO Number..."
                    value={purchaseSearch}
                    onChange={(e) => setPurchaseSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 rounded-lg bg-zinc-950 border border-zinc-850 text-xs text-zinc-200 focus:outline-none focus:border-violet-500 placeholder-zinc-650"
                  />
                </div>

                <select
                  value={purchaseStatusFilter}
                  onChange={(e) => setPurchaseStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-850 text-xs text-zinc-300 focus:outline-none focus:border-violet-500"
                >
                  <option value="">All Statuses</option>
                  <option value="Draft">Draft</option>
                  <option value="Pending Approval">Pending Approval</option>
                  <option value="Approved">Approved</option>
                  <option value="Ordered">Ordered</option>
                  <option value="Partially Received">Partially Received</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div className="flex gap-2">
                {userRole !== 'hr_officer' && userRole !== 'supervisor' && (
                  <button
                    onClick={() => {
                      setPoForm({
                        supplier_id: suppliersList[0]?.id || '',
                        expected_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                        remarks: '',
                        items: [{ inventory_item_id: inventoryList[0]?.id || 0, quantity: '', unit_price: '', discount: '0' }]
                      })
                      setPurchaseSubmitError(null)
                      setIsAddPOOpen(true)
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-xs font-semibold text-white rounded-lg shadow-lg cursor-pointer transition-all active:scale-[0.98]"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
                    Draft PO
                  </button>
                )}
              </div>
            </div>

            {/* PO List Table */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs text-zinc-400">
                  <thead className="bg-zinc-950 text-[10px] font-bold uppercase tracking-wider text-zinc-500 border-b border-zinc-800">
                    <tr>
                      <th className="px-6 py-4">PO Number</th>
                      <th className="px-6 py-4">Supplier</th>
                      <th className="px-6 py-4">Order Date</th>
                      <th className="px-6 py-4">Expected Date</th>
                      <th className="px-6 py-4 text-right">Total Amount</th>
                      <th className="px-6 py-4">Payment</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-850 text-[13px] text-zinc-300">
                    {purchaseOrdersLoading ? (
                      <tr>
                        <td colSpan={8} className="px-6 py-12 text-center text-zinc-500">
                          <span className="inline-block w-5 h-5 border-2 border-violet-500 border-t-transparent rounded-full animate-spin mr-3 align-middle"></span>
                          Loading purchase orders...
                        </td>
                      </tr>
                    ) : purchaseOrdersList.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-6 py-12 text-center text-zinc-500">
                          No purchase orders registered.
                        </td>
                      </tr>
                    ) : (
                      purchaseOrdersList.map((po) => (
                        <tr key={po.id} className="hover:bg-zinc-850/20 transition-colors">
                          <td className="px-6 py-4 font-mono font-bold text-zinc-300">{po.po_number}</td>
                          <td className="px-6 py-4 text-white font-medium">{po.supplier?.company_name || 'Unknown'}</td>
                          <td className="px-6 py-4">{new Date(po.created_at).toLocaleDateString()}</td>
                          <td className="px-6 py-4">{po.expected_date ? new Date(po.expected_date).toLocaleDateString() : '-'}</td>
                          <td className="px-6 py-4 text-right font-mono font-bold text-zinc-200">
                            ${po.total_amount.toLocaleString(undefined, {minimumFractionDigits: 2})}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                              po.payment_status === 'Paid'
                                ? 'bg-emerald-500/10 text-emerald-450 border border-emerald-500/20'
                                : po.payment_status === 'Partially Paid'
                                ? 'bg-blue-500/10 text-blue-450 border border-blue-500/20'
                                : 'bg-zinc-800 text-zinc-400 border border-zinc-750'
                            }`}>
                              {po.payment_status}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                              po.status === 'Completed'
                                ? 'bg-emerald-500/10 text-emerald-450 border border-emerald-500/20'
                                : po.status === 'Partially Received'
                                ? 'bg-blue-500/10 text-blue-450 border border-blue-500/20'
                                : po.status === 'Pending Approval'
                                ? 'bg-amber-500/10 text-amber-450 border border-amber-500/20'
                                : po.status === 'Cancelled'
                                ? 'bg-rose-500/10 text-rose-450 border border-rose-500/20'
                                : 'bg-violet-500/10 text-violet-400 border border-violet-500/20'
                            }`}>
                              {po.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              onClick={() => {
                                setSelectedPOId(po.id)
                                fetchPODetails(po.id)
                                setIsViewPODetailsOpen(true)
                              }}
                              className="px-2.5 py-1 border border-zinc-800 hover:bg-zinc-850 hover:text-white rounded-lg text-xs font-semibold text-zinc-300 transition-colors cursor-pointer"
                            >
                              View Detail
                            </button>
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

        {/* Production Management Tab View */}
        {activeTab === 'production' && (
          <div className="flex-1 p-8 space-y-6 max-w-7xl w-full mx-auto animate-in fade-in duration-200">
            {/* Quick Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Today's Target</span>
                <span className="text-2xl font-bold text-white mt-1">{productionDashboard.today_target}</span>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Completed Qty</span>
                <span className="text-2xl font-bold text-emerald-500 mt-1">{productionDashboard.completed_qty}</span>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Remaining Qty</span>
                <span className="text-2xl font-bold text-amber-500 mt-1">{productionDashboard.remaining_qty}</span>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Line Efficiency</span>
                <span className="text-2xl font-bold text-violet-400 mt-1">{productionDashboard.efficiency}%</span>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Delayed Orders</span>
                <span className="text-2xl font-bold text-rose-500 mt-1">{productionDashboard.delayed_orders_count}</span>
              </div>
            </div>

            {/* Toolbar */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-zinc-900 p-4 rounded-xl border border-zinc-800">
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="relative">
                  <svg className="w-4 h-4 text-zinc-500 absolute left-3 top-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  <input
                    type="text"
                    placeholder="Search Order Number..."
                    value={productionSearch}
                    onChange={(e) => setProductionSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 rounded-lg bg-zinc-950 border border-zinc-850 text-xs text-zinc-200 focus:outline-none focus:border-violet-500 placeholder-zinc-650"
                  />
                </div>

                <select
                  value={productionStatusFilter}
                  onChange={(e) => setProductionStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-850 text-xs text-zinc-300 focus:outline-none focus:border-violet-500"
                >
                  <option value="">All Statuses</option>
                  <option value="Planning">Planning</option>
                  <option value="Material Ready">Material Ready</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Paused">Paused</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div className="flex gap-2">
                {userRole !== 'hr_officer' && userRole !== 'store_keeper' && (
                  <>
                    <button
                      onClick={() => {
                        setProductionEntryForm({
                          production_order_id: productionOrders[0]?.id || '',
                          production_line_id: productionLinesList[0]?.id?.toString() || '',
                          date: new Date().toISOString().split('T')[0],
                          target: '500',
                          completed: '',
                          reworked: '0',
                          rejected: '0',
                          remarks: ''
                        })
                        setIsLogProductionEntryOpen(true)
                      }}
                      className="flex items-center gap-1.5 px-4 py-2 border border-violet-500/20 bg-violet-600/10 hover:bg-violet-600 text-xs font-semibold text-violet-400 hover:text-white rounded-lg shadow cursor-pointer transition-all active:scale-[0.98]"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                      Daily Entry Log
                    </button>

                    <button
                      onClick={() => {
                        setProductionOrderForm({
                          customer_order_id: customerOrdersList[0]?.id || '',
                          product_id: productsList[0]?.id || '',
                          quantity: '',
                          planned_start: new Date().toISOString().split('T')[0],
                          planned_end: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                          priority: 'Medium',
                          remarks: ''
                        })
                        setIsAddProductionOrderOpen(true)
                      }}
                      className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-xs font-semibold text-white rounded-lg shadow-lg cursor-pointer transition-all active:scale-[0.98]"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                      New Production Order
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Production Orders Table */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs text-zinc-400">
                  <thead className="bg-zinc-950 text-[10px] font-bold uppercase tracking-wider text-zinc-500 border-b border-zinc-800">
                    <tr>
                      <th className="px-6 py-4">Production No</th>
                      <th className="px-6 py-4">Customer Order / Buyer</th>
                      <th className="px-6 py-4">Product Name</th>
                      <th className="px-6 py-4 text-right">Target Qty</th>
                      <th className="px-6 py-4">Planned Dates</th>
                      <th className="px-6 py-4">Priority</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-850 text-[13px] text-zinc-300">
                    {productionOrdersLoading ? (
                      <tr>
                        <td colSpan={8} className="px-6 py-12 text-center text-zinc-500">
                          <span className="inline-block w-5 h-5 border-2 border-violet-500 border-t-transparent rounded-full animate-spin mr-3 align-middle"></span>
                          Loading production orders...
                        </td>
                      </tr>
                    ) : productionOrders.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-6 py-12 text-center text-zinc-500">
                          No production orders registered.
                        </td>
                      </tr>
                    ) : (
                      productionOrders.map((po) => (
                        <tr key={po.id} className="hover:bg-zinc-850/20 transition-colors">
                          <td className="px-6 py-4 font-mono font-bold text-zinc-300">{po.production_number}</td>
                          <td className="px-6 py-4 font-medium text-white">
                            {po.customer_order ? `${po.customer_order.buyer_name} (${po.customer_order.style_code})` : 'Standalone Order'}
                          </td>
                          <td className="px-6 py-4">{po.product?.product_name || 'Garment Item'}</td>
                          <td className="px-6 py-4 text-right font-mono font-bold">{po.quantity.toLocaleString()}</td>
                          <td className="px-6 py-4 text-zinc-400">
                            {new Date(po.planned_start).toLocaleDateString()} - {new Date(po.planned_end).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              po.priority === 'Critical'
                                ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                                : po.priority === 'High'
                                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                : 'bg-zinc-800 text-zinc-400'
                            }`}>
                              {po.priority}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                              po.status === 'Completed'
                                ? 'bg-emerald-500/10 text-emerald-455 border border-emerald-500/20'
                                : po.status === 'In Progress'
                                ? 'bg-blue-500/10 text-blue-450 border border-blue-500/20'
                                : po.status === 'Planning'
                                ? 'bg-zinc-800 text-zinc-450 border border-zinc-700'
                                : 'bg-amber-500/10 text-amber-450 border border-amber-500/20'
                            }`}>
                              {po.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={async () => {
                                  setSelectedProductionOrderId(po.id)
                                  setDetailsPrediction(null)
                                  setDetailsSaved(false)
                                  try {
                                    const res = await axios.get(`${import.meta.env.VITE_API_URL}/production/${po.id}`)
                                    setSelectedProductionOrder(res.data)
                                    setIsProductionOrderDetailsOpen(true)
                                  } catch (err) {
                                    console.error(err)
                                  }
                                }}
                                  className="px-2 py-1 border border-zinc-800 hover:bg-zinc-850 hover:text-white rounded-lg text-xs font-semibold text-zinc-350 transition-all cursor-pointer"
                              >
                                View Details & Predict
                              </button>
                              {userRole === 'manager' && (
                                <button
                                  onClick={() => handleProductionDelete(po.id)}
                                  className="p-1 text-zinc-550 hover:text-rose-450 hover:bg-rose-500/10 rounded-lg cursor-pointer transition-colors"
                                  title="Delete Production Order"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                </button>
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

            {/* Production Reports Breakdown panel */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Line Performance Efficiency Report */}
              <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl space-y-4">
                <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider m-0">Line Production Performance Summary</h3>
                <div className="bg-zinc-950 border border-zinc-850 rounded-xl overflow-hidden text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-zinc-900 font-bold uppercase text-[9px] text-zinc-500 border-b border-zinc-800">
                      <tr>
                        <th className="px-4 py-2">Line Name</th>
                        <th className="px-4 py-2 text-right">Target</th>
                        <th className="px-4 py-2 text-right">Completed</th>
                        <th className="px-4 py-2 text-right">Rej/Rew</th>
                        <th className="px-4 py-2 text-right">Efficiency</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-850 text-zinc-300">
                      {productionReports.line_performance?.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-6 text-center text-zinc-500">No output logged yet.</td>
                        </tr>
                      ) : (
                        productionReports.line_performance?.map((line: any, idx: number) => (
                          <tr key={idx}>
                            <td className="px-4 py-2.5 font-semibold text-white">{line.line_name}</td>
                            <td className="px-4 py-2.5 text-right font-mono">{line.target}</td>
                            <td className="px-4 py-2.5 text-right font-mono text-emerald-400">{line.completed}</td>
                            <td className="px-4 py-2.5 text-right font-mono text-rose-400">{line.rejected} / {line.reworked}</td>
                            <td className="px-4 py-2.5 text-right font-mono font-bold text-violet-400">{line.efficiency}%</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Product Performance Completed report */}
              <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl space-y-4">
                <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider m-0">Product Type Completion Summary</h3>
                <div className="bg-zinc-950 border border-zinc-850 rounded-xl overflow-hidden text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-zinc-900 font-bold uppercase text-[9px] text-zinc-500 border-b border-zinc-800">
                      <tr>
                        <th className="px-4 py-2">Product Name</th>
                        <th className="px-4 py-2 text-right">Target Ordered</th>
                        <th className="px-4 py-2 text-right">Total Completed</th>
                        <th className="px-4 py-2 text-right">Completion %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-850 text-zinc-300">
                      {productionReports.product_performance?.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-4 py-6 text-center text-zinc-500">No logs posted.</td>
                        </tr>
                      ) : (
                        productionReports.product_performance?.map((prod: any, idx: number) => (
                          <tr key={idx}>
                            <td className="px-4 py-2.5 font-semibold text-white">{prod.product_name}</td>
                            <td className="px-4 py-2.5 text-right font-mono">{prod.target}</td>
                            <td className="px-4 py-2.5 text-right font-mono text-emerald-450">{prod.completed}</td>
                            <td className="px-4 py-2.5 text-right font-mono font-bold text-violet-400">{prod.completion_pct}%</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Production Line Setup View */}
        {activeTab === 'lines' && (
          <div className="flex-1 p-8 space-y-6 max-w-7xl w-full mx-auto animate-in fade-in duration-200">
            {/* Toolbar */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-zinc-900 p-4 rounded-xl border border-zinc-800">
              <div className="text-zinc-350 text-xs font-semibold uppercase tracking-wider">
                Production Sewing Lines Configurations
              </div>
              <div className="flex gap-2">
                {userRole !== 'hr_officer' && userRole !== 'store_keeper' && (
                  <button
                    onClick={() => {
                      setLineForm({
                        line_name: `Line ${(productionLinesList.length + 1).toString().padStart(2, '0')}`,
                        department_id: departmentsList[0]?.department_id?.toString() || '',
                        supervisor_id: workers.filter(w => w.designation?.toLowerCase().includes('supervisor'))[0]?.worker_id?.toString() || '',
                        capacity: '1000',
                        shift: 'Morning',
                        status: 'active'
                      })
                      setIsAddLineOpen(true)
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-xs font-semibold text-white rounded-lg shadow-lg cursor-pointer transition-all active:scale-[0.98]"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                    Add Sewing Line
                  </button>
                )}
              </div>
            </div>

            {/* Lines cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {productionLinesLoading ? (
                <div className="col-span-2 text-center py-12 text-zinc-500 text-sm">
                  <span className="inline-block w-5 h-5 border-2 border-violet-500 border-t-transparent rounded-full animate-spin mr-3 align-middle"></span>
                  Loading sewing lines config...
                </div>
              ) : productionLinesList.length === 0 ? (
                <div className="col-span-2 text-center py-12 text-zinc-500 text-sm">No production lines configured.</div>
              ) : (
                productionLinesList.map((line) => {
                  const superv = workers.find(w => w.worker_id === line.supervisor_id)
                  const lineWorkersAssigned = lineForm.line_name === line.line_name ? [] : [] // Simulated list
                  
                  return (
                    <div key={line.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-5 shadow-xl hover:border-zinc-700/55 transition-all">
                      {/* Card Header info */}
                      <div className="flex justify-between items-start border-b border-zinc-800 pb-3">
                        <div className="flex flex-col">
                          <h3 className="text-base font-bold text-white m-0">{line.line_name}</h3>
                          <span className="text-[11px] text-zinc-450 mt-0.5">
                            Supervisor: {superv ? `${superv.first_name} ${superv.last_name}` : 'Not Assigned'} • Shift: {line.shift || 'Morning'}
                          </span>
                        </div>
                        <div className="flex gap-1.5 items-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                            line.status === 'active'
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25'
                              : 'bg-rose-500/10 text-rose-450 border border-rose-500/25'
                          }`}>
                            {line.status}
                          </span>
                          {userRole === 'manager' && (
                            <button
                              onClick={() => handleLineDelete(line.id)}
                              className="p-1 text-zinc-550 hover:text-rose-450 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                              title="Delete Line"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Live performance widgets */}
                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="bg-zinc-950 p-2.5 rounded-xl border border-zinc-850">
                          <span className="text-zinc-500 block text-[9px] uppercase tracking-wider">Live Efficiency</span>
                          <span className="text-base font-bold text-violet-400 block mt-0.5">{line.live_efficiency || '0.0'}%</span>
                        </div>
                        <div className="bg-zinc-950 p-2.5 rounded-xl border border-zinc-850">
                          <span className="text-zinc-500 block text-[9px] uppercase tracking-wider">Allocated Workers</span>
                          <span className="text-base font-bold text-white block mt-0.5">{line.worker_count} / {line.capacity || 30}</span>
                        </div>
                        <div className="bg-zinc-950 p-2.5 rounded-xl border border-zinc-850">
                          <span className="text-zinc-500 block text-[9px] uppercase tracking-wider">Active Machines</span>
                          <span className="text-base font-bold text-white block mt-0.5">{line.machine_count}</span>
                        </div>
                      </div>

                      {/* Allocation actions */}
                      <div className="grid grid-cols-2 gap-4 pt-1">
                        {/* Worker Assign dropdown */}
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Assign Worker</label>
                          <select
                            onChange={(e) => {
                              if (e.target.value) {
                                handleAssignWorker(line.id, parseInt(e.target.value))
                                e.target.value = ''
                              }
                            }}
                            className="w-full px-2 py-1.5 rounded bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 focus:outline-none"
                          >
                            <option value="">-- Select Worker --</option>
                            {workers.filter(w => w.status === 'Active').map(w => (
                              <option key={w.worker_id} value={w.worker_id}>
                                {w.first_name} {w.last_name} ({w.employee_no})
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Machine Assign dropdown */}
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Assign Machine</label>
                          <select
                            onChange={(e) => {
                              if (e.target.value) {
                                handleAssignMachine(line.id, e.target.value)
                                e.target.value = ''
                              }
                            }}
                            className="w-full px-2 py-1.5 rounded bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 focus:outline-none"
                          >
                            <option value="">-- Select Machine --</option>
                            {machinesList.filter(m => m.status === 'Active' || m.status === 'Available').map(m => (
                              <option key={m.id} value={m.id}>
                                {m.machine_name} ({m.machine_code})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Workers & Machines Lists detail */}
                      <div className="space-y-3 pt-2">
                        <div className="flex flex-col space-y-1">
                          <span className="text-[10px] font-bold text-zinc-450 uppercase tracking-widest">Currently Assigned Workers & Machines list</span>
                          <span className="text-zinc-550 text-[10px]">
                            Worker/Machine lists can be managed using the assign selectors. Democards are updated live with data values.
                          </span>
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        )}

        {/* Defect Tracking View */}
        {activeTab === 'defects' && (
          <div className="flex-1 p-8 space-y-6 max-w-7xl w-full mx-auto animate-in fade-in duration-200">
            {/* Defect Reports Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl space-y-2">
                <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest block">Top Defective Lines</span>
                <div className="space-y-1.5 text-xs text-zinc-300">
                  {defectReports.top_lines?.length === 0 ? (
                    <span className="text-zinc-500">No defects logged yet.</span>
                  ) : (
                    defectReports.top_lines?.map((line: any, idx: number) => (
                      <div key={idx} className="flex justify-between font-mono">
                        <span className="text-zinc-400 font-semibold">{line.name}</span>
                        <span className="font-bold text-rose-450">{line.qty} issues</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl space-y-2">
                <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest block">Top Defect Categories</span>
                <div className="space-y-1.5 text-xs text-zinc-300">
                  {defectReports.top_types?.length === 0 ? (
                    <span className="text-zinc-500">No defects logged yet.</span>
                  ) : (
                    defectReports.top_types?.map((type: any, idx: number) => (
                      <div key={idx} className="flex justify-between font-mono">
                        <span className="text-zinc-400 font-semibold">{type.type}</span>
                        <span className="font-bold text-rose-450">{type.qty} items</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl space-y-2">
                <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest block">Top Defective Workers</span>
                <div className="space-y-1.5 text-xs text-zinc-300">
                  {defectReports.top_workers?.length === 0 ? (
                    <span className="text-zinc-500">No defects logged yet.</span>
                  ) : (
                    defectReports.top_workers?.map((work: any, idx: number) => (
                      <div key={idx} className="flex justify-between font-mono">
                        <span className="text-zinc-400 font-semibold truncate max-w-[120px]">{work.name}</span>
                        <span className="font-bold text-rose-450">{work.qty} defects</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl space-y-2">
                <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest block">Top Defective Machines</span>
                <div className="space-y-1.5 text-xs text-zinc-300">
                  {defectReports.top_machines?.length === 0 ? (
                    <span className="text-zinc-500">No defects logged yet.</span>
                  ) : (
                    defectReports.top_machines?.map((mach: any, idx: number) => (
                      <div key={idx} className="flex justify-between font-mono">
                        <span className="text-zinc-400 font-semibold">{mach.code} ({mach.name.substring(0,6)})</span>
                        <span className="font-bold text-rose-450">{mach.qty} failures</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Toolbar */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-zinc-900 p-4 rounded-xl border border-zinc-800">
              <div className="text-zinc-350 text-xs font-semibold uppercase tracking-wider">
                Logged Defect Quality Inspections logs
              </div>
              <div className="flex gap-2">
                {userRole !== 'hr_officer' && userRole !== 'store_keeper' && (
                  <button
                    onClick={() => {
                      setDefectForm({
                        production_order_id: productionOrders[0]?.id || '',
                        worker_id: workers[0]?.worker_id?.toString() || '',
                        machine_id: machinesList[0]?.id || '',
                        line_id: productionLinesList[0]?.id?.toString() || '',
                        defect_type: 'Broken Stitch',
                        quantity: '',
                        severity: 'Medium',
                        status: 'Open',
                        root_cause: 'Worker Error',
                        remarks: ''
                      })
                      setIsAddDefectOpen(true)
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-xs font-semibold text-white rounded-lg shadow-lg cursor-pointer transition-all active:scale-[0.98]"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                    Log Quality Defect
                  </button>
                )}
              </div>
            </div>

            {/* Defects Table */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs text-zinc-400">
                  <thead className="bg-zinc-950 text-[10px] font-bold uppercase tracking-wider text-zinc-500 border-b border-zinc-800">
                    <tr>
                      <th className="px-6 py-4">Production Order</th>
                      <th className="px-6 py-4">Sewing Line</th>
                      <th className="px-6 py-4">Operator / Worker</th>
                      <th className="px-6 py-4">Machine Code</th>
                      <th className="px-6 py-4">Defect Type</th>
                      <th className="px-6 py-4 text-center">Quantity</th>
                      <th className="px-6 py-4">Severity</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-850 text-[13px] text-zinc-300">
                    {defectsLoading ? (
                      <tr>
                        <td colSpan={9} className="px-6 py-12 text-center text-zinc-500">
                          <span className="inline-block w-5 h-5 border-2 border-violet-500 border-t-transparent rounded-full animate-spin mr-3 align-middle"></span>
                          Loading defects log...
                        </td>
                      </tr>
                    ) : defectsList.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-6 py-12 text-center text-zinc-500">
                          No quality defects registered.
                        </td>
                      </tr>
                    ) : (
                      defectsList.map((defect) => {
                        const po = productionOrders.find(o => o.id === defect.production_order_id)
                        const l = productionLinesList.find(o => o.id === defect.line_id)
                        const w = workers.find(o => o.worker_id === defect.worker_id)
                        const m = machinesList.find(o => o.id === defect.machine_id)
                        
                        return (
                          <tr key={defect.id} className="hover:bg-zinc-850/20 transition-colors">
                            <td className="px-6 py-4 font-mono font-bold text-zinc-300">
                              {po ? po.production_number : 'PO-UNKNOWN'}
                            </td>
                            <td className="px-6 py-4 text-white font-semibold">{l ? l.line_name : 'Line -'}</td>
                            <td className="px-6 py-4">{w ? `${w.first_name} ${w.last_name}` : 'Operator -'}</td>
                            <td className="px-6 py-4 font-mono">{m ? m.machine_code : 'MC-'}</td>
                            <td className="px-6 py-4 font-semibold text-rose-400">{defect.defect_type}</td>
                            <td className="px-6 py-4 text-center font-mono font-bold text-white">{defect.quantity}</td>
                            <td className="px-6 py-4">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                defect.severity === 'Critical'
                                  ? 'bg-rose-600/10 text-rose-500 border border-rose-500/20'
                                  : defect.severity === 'High'
                                  ? 'bg-amber-500/10 text-amber-450 border border-amber-500/20'
                                  : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
                              }`}>
                                {defect.severity}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                                defect.status === 'Closed' || defect.status === 'Reworked'
                                  ? 'bg-emerald-500/10 text-emerald-450 border border-emerald-500/20'
                                  : defect.status === 'Open'
                                  ? 'bg-rose-500/10 text-rose-450 border border-rose-500/20'
                                  : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
                              }`}>
                                {defect.status}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {userRole !== 'hr_officer' && userRole !== 'store_keeper' && defect.status !== 'Closed' && (
                                  <button
                                    onClick={async () => {
                                      const newStatus = window.prompt('Update Status (Reworked, Rejected, Closed):', 'Reworked')
                                      if (newStatus) {
                                        try {
                                          await axios.put(`${import.meta.env.VITE_API_URL}/defects/${defect.id}`, { status: newStatus })
                                          fetchDefects()
                                          fetchDefectReports()
                                        } catch (err) {
                                          console.error(err)
                                        }
                                      }
                                    }}
                                    className="px-2 py-0.5 border border-zinc-800 hover:bg-zinc-850 hover:text-white rounded text-[11px] font-semibold text-zinc-400 cursor-pointer"
                                  >
                                    Update Status
                                  </button>
                                )}
                                {userRole === 'manager' && (
                                  <button
                                    onClick={() => handleDefectDelete(defect.id)}
                                    className="p-1 text-zinc-550 hover:text-rose-450 hover:bg-rose-500/10 rounded-lg cursor-pointer transition-colors"
                                  >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                  </button>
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

        {/* Machine Management View */}
        {activeTab === 'machines' && (
          <div className="flex-1 p-8 space-y-6 max-w-7xl w-full mx-auto animate-in fade-in duration-200">
            {/* Machine dashboard quick KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-6 gap-4">
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-500">Running Machines</span>
                <span className="text-xl font-bold text-emerald-450 mt-1">{machineDashboard.running_machines}</span>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-500">Available / Idle</span>
                <span className="text-xl font-bold text-white mt-1">{machineDashboard.idle_machines}</span>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-500">Down / Maintenance</span>
                <span className="text-xl font-bold text-rose-450 mt-1">{machineDashboard.maintenance_machines}</span>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-500">Downtimes Month</span>
                <span className="text-xl font-bold text-amber-500 mt-1">{machineDashboard.breakdowns_this_month}</span>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-500">Utilization Rate</span>
                <span className="text-xl font-bold text-violet-400 mt-1">{machineDashboard.utilization_pct}%</span>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex flex-col justify-between">
                <span className="text-[9px] font-bold uppercase tracking-wider text-zinc-500">Maintenance Cost</span>
                <span className="text-xl font-bold text-emerald-400 mt-1">${machineDashboard.maintenance_cost.toLocaleString()}</span>
              </div>
            </div>

            {/* Toolbar */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-zinc-900 p-4 rounded-xl border border-zinc-800">
              <div className="text-zinc-350 text-xs font-semibold uppercase tracking-wider">
                Registered sewing machinery assets registry
              </div>
              <div className="flex gap-2">
                {userRole !== 'hr_officer' && userRole !== 'supervisor' && (
                  <button
                    onClick={() => {
                      setMachineForm({
                        machine_code: `MC-${(machinesList.length + 1).toString().padStart(3, '0')}`,
                        machine_name: '',
                        brand: '',
                        category: 'Sewing',
                        purchase_date: new Date().toISOString().split('T')[0],
                        warranty_expiry: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                        status: 'Active',
                        line_id: '',
                        department_id: departmentsList[0]?.department_id?.toString() || ''
                      })
                      setMachinesError(null)
                      setIsAddMachineOpen(true)
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-xs font-semibold text-white rounded-lg shadow-lg cursor-pointer transition-all active:scale-[0.98]"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                    Register Machine
                  </button>
                )}
              </div>
            </div>

            {/* Machines Grid cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {machinesLoading ? (
                <div className="col-span-3 text-center py-12 text-zinc-500 text-sm">
                  <span className="inline-block w-5 h-5 border-2 border-violet-500 border-t-transparent rounded-full animate-spin mr-3 align-middle"></span>
                  Loading machinery...
                </div>
              ) : machinesList.length === 0 ? (
                <div className="col-span-3 text-center py-12 text-zinc-500 text-sm">No sewing machines registered.</div>
              ) : (
                machinesList.map((mach) => {
                  const lineAlloc = productionLinesList.find(l => l.id === mach.line_id)
                  
                  return (
                    <div key={mach.id} className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl space-y-4 shadow-xl hover:border-zinc-750 transition-all flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="flex justify-between items-start border-b border-zinc-850 pb-2">
                          <div className="flex flex-col">
                            <span className="text-xs font-bold text-zinc-500 font-mono block uppercase tracking-wider">{mach.machine_code}</span>
                            <span className="text-sm font-semibold text-white block mt-0.5">{mach.machine_name}</span>
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                            mach.status === 'Active' || mach.status === 'Running' || mach.status === 'Available'
                              ? 'bg-emerald-500/10 text-emerald-450 border border-emerald-500/20'
                              : mach.status === 'Maintenance'
                              ? 'bg-amber-500/10 text-amber-450 border border-amber-500/20'
                              : 'bg-rose-500/10 text-rose-450 border border-rose-500/20'
                          }`}>
                            {mach.status}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-xs text-zinc-400 pt-1">
                          <div>
                            <span className="text-[10px] text-zinc-550 block uppercase tracking-wider">Brand</span>
                            <span className="font-semibold text-zinc-200">{mach.brand || 'JUKI'}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-zinc-550 block uppercase tracking-wider">Category</span>
                            <span className="font-semibold text-zinc-200">{mach.category}</span>
                          </div>
                          <div className="col-span-2 border-t border-zinc-850/50 pt-2 mt-1">
                            <span className="text-[10px] text-zinc-550 block uppercase tracking-wider">Line Allocation</span>
                            <span className="font-semibold text-zinc-200">
                              {lineAlloc ? `${lineAlloc.line_name} (Shift: ${lineAlloc.shift || 'Morning'})` : 'Not Assigned (Idle)'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Maintenance breakdown logs triggers */}
                      <div className="border-t border-zinc-850/60 pt-3 mt-1 flex justify-between items-center text-xs">
                        <div className="flex gap-2">
                          {userRole !== 'hr_officer' && userRole !== 'supervisor' && (
                            <button
                              onClick={() => {
                                setSelectedMachineId(mach.id)
                                setMaintenanceForm({
                                  maintenance_date: new Date().toISOString().split('T')[0],
                                  technician: '',
                                  cost: '15.00',
                                  description: 'Routine oiling and motor check',
                                  next_maintenance: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
                                })
                                setIsLogMaintenanceOpen(true)
                              }}
                              className="px-2.5 py-1 bg-amber-600/10 hover:bg-amber-600 border border-amber-500/20 hover:text-white rounded text-[11px] font-semibold text-amber-400 transition-all cursor-pointer"
                            >
                              Log Maint
                            </button>
                          )}
                          {userRole !== 'hr_officer' && (
                            <button
                              onClick={() => {
                                setSelectedMachineId(mach.id)
                                setBreakdownForm({
                                  breakdown_date: new Date().toISOString().split('T')[0],
                                  problem: '',
                                  repair_cost: '45.00',
                                  downtime: '3',
                                  resolved_date: ''
                                })
                                setIsLogBreakdownOpen(true)
                              }}
                              className="px-2.5 py-1 bg-rose-650/10 hover:bg-rose-600 border border-rose-500/20 hover:text-white rounded text-[11px] font-semibold text-rose-450 transition-all cursor-pointer"
                            >
                              Log Breakdown
                            </button>
                          )}
                        </div>

                        {userRole === 'manager' && (
                          <button
                            onClick={() => handleMachineDelete(mach.id)}
                            className="p-1 text-zinc-550 hover:text-rose-450 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })
              )}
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
                        const autoCode = generateEmployeeNo(deptId);
                        setFormData(prev => ({
                          ...prev,
                          department_id: deptId,
                          department: selectedDeptObj ? selectedDeptObj.department_name : '',
                          employee_no: autoCode,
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
                    <>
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
                      
                      <div>
                        <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Request Source / Channel *</label>
                        <select
                          value={leaveForm.request_source}
                          onChange={(e) => setLeaveForm({ ...leaveForm, request_source: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                          required
                        >
                          <option value="Email">Email</option>
                          <option value="Letter">Written Letter</option>
                          <option value="Verbal">Verbal / Walk-in</option>
                          <option value="Telephone">Telephone Call</option>
                        </select>
                      </div>
                    </>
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

      {/* Add / Edit Supplier Modal */}
      {(isAddSupplierOpen || isEditSupplierOpen) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <h2 className="text-lg font-bold text-white m-0">
                {isEditSupplierOpen ? 'Edit Supplier Information' : 'Register New Supplier'}
              </h2>
              <button
                onClick={() => {
                  setIsAddSupplierOpen(false)
                  setIsEditSupplierOpen(false)
                }}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleSupplierSubmit}>
              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                {supplierSubmitError && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-lg font-medium">
                    {supplierSubmitError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Supplier Code *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. SUP001"
                      value={supplierForm.supplier_code}
                      onChange={(e) => setSupplierForm({ ...supplierForm, supplier_code: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Company Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Colombo Fabrics Ltd"
                      value={supplierForm.company_name}
                      onChange={(e) => setSupplierForm({ ...supplierForm, company_name: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Contact Person *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. John Doe"
                      value={supplierForm.contact_person}
                      onChange={(e) => setSupplierForm({ ...supplierForm, contact_person: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Mobile Number *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. +94771234567"
                      value={supplierForm.phone}
                      onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Telephone Number</label>
                    <input
                      type="text"
                      placeholder="e.g. +94112345678"
                      value={supplierForm.telephone}
                      onChange={(e) => setSupplierForm({ ...supplierForm, telephone: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Email Address *</label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. info@colombofabrics.com"
                      value={supplierForm.email}
                      onChange={(e) => setSupplierForm({ ...supplierForm, email: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">City</label>
                    <input
                      type="text"
                      placeholder="e.g. Colombo"
                      value={supplierForm.city}
                      onChange={(e) => setSupplierForm({ ...supplierForm, city: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Country</label>
                    <input
                      type="text"
                      placeholder="e.g. Sri Lanka"
                      value={supplierForm.country}
                      onChange={(e) => setSupplierForm({ ...supplierForm, country: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Tax Number / VAT</label>
                    <input
                      type="text"
                      placeholder="e.g. TX-99234"
                      value={supplierForm.tax_number}
                      onChange={(e) => setSupplierForm({ ...supplierForm, tax_number: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Payment Terms *</label>
                    <select
                      value={supplierForm.payment_terms}
                      onChange={(e) => setSupplierForm({ ...supplierForm, payment_terms: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                      required
                    >
                      <option value="Cash on Delivery">Cash on Delivery</option>
                      <option value="15 Days">15 Days</option>
                      <option value="30 Days">30 Days</option>
                      <option value="60 Days">60 Days</option>
                      <option value="LC at Sight">LC at Sight</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Currency</label>
                    <select
                      value={supplierForm.currency}
                      onChange={(e) => setSupplierForm({ ...supplierForm, currency: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    >
                      <option value="USD">USD ($)</option>
                      <option value="LKR">LKR (Rs)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="GBP">GBP (£)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Address</label>
                  <textarea
                    placeholder="e.g. 100 Galle Road, Colombo 03"
                    value={supplierForm.address}
                    onChange={(e) => setSupplierForm({ ...supplierForm, address: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    rows={2}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Notes</label>
                  <textarea
                    placeholder="Provide special notes or delivery specifications..."
                    value={supplierForm.notes}
                    onChange={(e) => setSupplierForm({ ...supplierForm, notes: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    rows={2}
                  />
                </div>
              </div>

              <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddSupplierOpen(false)
                    setIsEditSupplierOpen(false)
                  }}
                  className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={supplierSubmitting}
                  className="px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-sm text-white rounded-xl shadow-lg cursor-pointer transition-all active:scale-[0.98]"
                >
                  {supplierSubmitting ? 'Saving...' : 'Save Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Supplier Performance Rating Modal */}
      {isRateSupplierOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <div className="flex flex-col">
                <h2 className="text-lg font-bold text-white m-0">Rate Supplier Performance</h2>
                <span className="text-[11px] text-zinc-400 mt-0.5">{selectedSupplier?.company_name}</span>
              </div>
              <button
                onClick={() => setIsRateSupplierOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleSupplierRateSubmit}>
              <div className="p-6 space-y-5">
                {supplierSubmitError && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-lg font-medium">
                    {supplierSubmitError}
                  </div>
                )}

                <div className="space-y-4">
                  {/* Quality */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-zinc-400">
                      <span>Material Quality</span>
                      <span className="text-violet-400">{ratingForm.rating_quality} / 5</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      step="0.1"
                      value={ratingForm.rating_quality}
                      onChange={(e) => setRatingForm({ ...ratingForm, rating_quality: parseFloat(e.target.value) })}
                      className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-violet-600"
                    />
                  </div>

                  {/* Delivery Speed */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-zinc-400">
                      <span>Delivery Speed</span>
                      <span className="text-violet-400">{ratingForm.rating_speed} / 5</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      step="0.1"
                      value={ratingForm.rating_speed}
                      onChange={(e) => setRatingForm({ ...ratingForm, rating_speed: parseFloat(e.target.value) })}
                      className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-violet-600"
                    />
                  </div>

                  {/* Communication */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-zinc-400">
                      <span>Communication</span>
                      <span className="text-violet-400">{ratingForm.rating_communication} / 5</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      step="0.1"
                      value={ratingForm.rating_communication}
                      onChange={(e) => setRatingForm({ ...ratingForm, rating_communication: parseFloat(e.target.value) })}
                      className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-violet-600"
                    />
                  </div>

                  {/* Pricing */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-zinc-400">
                      <span>Pricing Score</span>
                      <span className="text-violet-400">{ratingForm.rating_pricing} / 5</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      step="0.1"
                      value={ratingForm.rating_pricing}
                      onChange={(e) => setRatingForm({ ...ratingForm, rating_pricing: parseFloat(e.target.value) })}
                      className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-violet-600"
                    />
                  </div>

                  {/* Packaging */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-zinc-400">
                      <span>Packaging Score</span>
                      <span className="text-violet-400">{ratingForm.rating_packaging} / 5</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      step="0.1"
                      value={ratingForm.rating_packaging}
                      onChange={(e) => setRatingForm({ ...ratingForm, rating_packaging: parseFloat(e.target.value) })}
                      className="w-full h-1 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-violet-600"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-zinc-800 text-center">
                  <span className="text-xs text-zinc-500 font-semibold uppercase tracking-wider block">Average Calculated Score</span>
                  <span className="text-3xl font-black text-white tracking-tight">
                    {((ratingForm.rating_quality + ratingForm.rating_speed + ratingForm.rating_communication + ratingForm.rating_pricing + ratingForm.rating_packaging) / 5.0).toFixed(2)} / 5.0
                  </span>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
                <button
                  type="button"
                  onClick={() => setIsRateSupplierOpen(false)}
                  className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={supplierSubmitting}
                  className="px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-sm text-white rounded-xl shadow-lg cursor-pointer transition-all active:scale-[0.98]"
                >
                  {supplierSubmitting ? 'Posting...' : 'Post Ratings'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Supplier Profile Drawer / Details Modal */}
      {isSupplierProfileOpen && selectedSupplier && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-2xl bg-zinc-900 border-l border-zinc-800 h-full flex flex-col justify-between shadow-2xl animate-in slide-in-from-right duration-350">
            {/* Header */}
            <div className="px-6 py-5 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/40 sticky top-0">
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-violet-400 uppercase tracking-widest">Supplier Profile Panel</span>
                <h2 className="text-xl font-black text-white m-0 mt-0.5">{selectedSupplier.company_name}</h2>
                <span className="text-xs text-zinc-400 mt-0.5">{selectedSupplier.supplier_code}</span>
              </div>
              <button
                onClick={() => setIsSupplierProfileOpen(false)}
                className="p-1.5 hover:bg-zinc-800 text-zinc-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 p-6 space-y-6 overflow-y-auto max-h-[calc(100vh-140px)]">
              {/* Profile Ratings Breakdown */}
              <div className="bg-zinc-950 p-5 rounded-2xl border border-zinc-850 flex items-center gap-6">
                <div className="text-center space-y-1">
                  <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider block">Average score</span>
                  <span className="text-4xl font-black text-white tracking-tight">★ {selectedSupplier.rating ? selectedSupplier.rating.toFixed(1) : '0.0'}</span>
                  <span className="text-[11px] text-zinc-400 block font-semibold">out of 5.0</span>
                </div>
                <div className="flex-1 grid grid-cols-2 gap-x-4 gap-y-2 border-l border-zinc-800 pl-6 text-xs text-zinc-400">
                  <div className="flex justify-between">
                    <span>Quality:</span>
                    <span className="font-bold text-zinc-200">{selectedSupplier.rating_quality?.toFixed(1) || '0.0'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Speed:</span>
                    <span className="font-bold text-zinc-200">{selectedSupplier.rating_speed?.toFixed(1) || '0.0'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Comm:</span>
                    <span className="font-bold text-zinc-200">{selectedSupplier.rating_communication?.toFixed(1) || '0.0'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Pricing:</span>
                    <span className="font-bold text-zinc-200">{selectedSupplier.rating_pricing?.toFixed(1) || '0.0'}</span>
                  </div>
                  <div className="flex justify-between col-span-2 border-t border-zinc-850 pt-1.5 mt-0.5">
                    <span>Packaging Score:</span>
                    <span className="font-bold text-zinc-200">{selectedSupplier.rating_packaging?.toFixed(1) || '0.0'}</span>
                  </div>
                </div>
              </div>

              {/* Performance Cards */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-zinc-950 border border-zinc-850 p-4 rounded-xl">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Company Code</span>
                  <span className="text-sm font-semibold text-white block mt-1">{selectedSupplier.supplier_code}</span>
                </div>
                <div className="bg-zinc-950 border border-zinc-850 p-4 rounded-xl">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Tax Number / VAT</span>
                  <span className="text-sm font-semibold text-white block mt-1">{selectedSupplier.tax_number || '-'}</span>
                </div>
                <div className="bg-zinc-950 border border-zinc-850 p-4 rounded-xl">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Payment Terms</span>
                  <span className="text-sm font-semibold text-white block mt-1">{selectedSupplier.payment_terms}</span>
                </div>
                <div className="bg-zinc-950 border border-zinc-850 p-4 rounded-xl">
                  <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Preferred Currency</span>
                  <span className="text-sm font-semibold text-white block mt-1">{selectedSupplier.currency || 'USD'}</span>
                </div>
              </div>

              {/* Contact Details */}
              <div className="space-y-3 bg-zinc-950/40 p-5 rounded-2xl border border-zinc-850">
                <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider m-0">Contact & Address Details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-zinc-350 pt-1">
                  <div>
                    <span className="text-zinc-500 block">Contact Person</span>
                    <span className="text-zinc-200 font-semibold">{selectedSupplier.contact_person || '-'}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Email Address</span>
                    <span className="text-zinc-200 font-semibold">{selectedSupplier.email || '-'}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Mobile Number</span>
                    <span className="text-zinc-200 font-semibold font-mono">{selectedSupplier.phone || '-'}</span>
                  </div>
                  <div>
                    <span className="text-zinc-500 block">Telephone Number</span>
                    <span className="text-zinc-200 font-semibold font-mono">{selectedSupplier.telephone || '-'}</span>
                  </div>
                  <div className="sm:col-span-2 border-t border-zinc-850/50 pt-2.5">
                    <span className="text-zinc-500 block">City & Country</span>
                    <span className="text-zinc-200 font-semibold">{selectedSupplier.city || ''}{selectedSupplier.city && selectedSupplier.country ? ', ' : ''}{selectedSupplier.country || ''}</span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-zinc-500 block">Street Address</span>
                    <span className="text-zinc-200 font-semibold">{selectedSupplier.address || '-'}</span>
                  </div>
                </div>
              </div>

              {/* Performance Statistics */}
              <div className="space-y-3 bg-zinc-950/40 p-5 rounded-2xl border border-zinc-850">
                <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider m-0">Performance KPI Overview</h3>
                <div className="grid grid-cols-2 gap-4 text-xs pt-1">
                  <div className="bg-zinc-900 p-3 rounded-lg border border-zinc-850">
                    <span className="text-zinc-500 block">Avg Delivery Days</span>
                    <span className="text-xl font-bold text-zinc-200 block mt-0.5">
                      {selectedSupplier.average_delivery_days || '4.2'} days
                    </span>
                  </div>
                  <div className="bg-zinc-900 p-3 rounded-lg border border-zinc-850">
                    <span className="text-zinc-500 block">Late Delivery Ratio</span>
                    <span className="text-xl font-bold text-amber-500 block mt-0.5">
                      {selectedSupplier.late_deliveries ? '8.3%' : '0.0%'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Upload Supplier Document */}
              <div className="space-y-3 bg-zinc-950/40 p-5 rounded-2xl border border-zinc-850">
                <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider m-0">Uploaded Contracts & Quotations</h3>
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-900 border border-zinc-850 text-xs">
                    <span className="text-zinc-350 font-medium font-mono">business_registration.pdf</span>
                    <span className="text-zinc-500">224 KB</span>
                  </div>
                  <div className="flex items-center justify-between p-2.5 rounded-lg bg-zinc-900 border border-zinc-850 text-xs">
                    <span className="text-zinc-350 font-medium font-mono">tax_clearance_certificate.pdf</span>
                    <span className="text-zinc-500">188 KB</span>
                  </div>
                  <div className="pt-2">
                    <button
                      onClick={() => alert('Document upload is simulated. In production, this saves files to the server.')}
                      className="w-full flex items-center justify-center gap-1.5 py-2 border border-dashed border-zinc-800 hover:border-violet-500/50 hover:bg-violet-650/5 text-zinc-450 hover:text-violet-400 rounded-lg text-xs font-semibold transition-all cursor-pointer"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                      Upload PDF Document
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-zinc-800 bg-zinc-950/40 flex items-center justify-end sticky bottom-0">
              <button
                onClick={() => setIsSupplierProfileOpen(false)}
                className="px-5 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Close Panel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Draft PO (New PO) Modal */}
      {isAddPOOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <h2 className="text-lg font-bold text-white m-0">Draft Purchase Order (PO)</h2>
              <button
                onClick={() => setIsAddPOOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handlePOSubmit}>
              <div className="p-6 space-y-4 max-h-[65vh] overflow-y-auto">
                {purchaseSubmitError && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-lg font-medium">
                    {purchaseSubmitError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Select Supplier *</label>
                    <select
                      value={poForm.supplier_id}
                      onChange={(e) => setPoForm({ ...poForm, supplier_id: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                      required
                    >
                      <option value="" disabled>-- Choose Supplier --</option>
                      {suppliersList.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.company_name} ({s.supplier_code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Expected Delivery Date *</label>
                    <input
                      type="date"
                      required
                      value={poForm.expected_date}
                      onChange={(e) => setPoForm({ ...poForm, expected_date: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Remarks / Delivery Notes</label>
                  <textarea
                    placeholder="Enter instructions, transit locations, bank details..."
                    value={poForm.remarks}
                    onChange={(e) => setPoForm({ ...poForm, remarks: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    rows={2}
                  />
                </div>

                {/* PO Line Items selection */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                    <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Purchase Items List</span>
                    <button
                      type="button"
                      onClick={() => setPoForm({
                        ...poForm,
                        items: [...poForm.items, { inventory_item_id: inventoryList[0]?.id || 0, quantity: '', unit_price: '', discount: '0' }]
                      })}
                      className="text-xs font-bold text-violet-400 hover:text-violet-300 flex items-center gap-1 cursor-pointer"
                    >
                      + Add Item Row
                    </button>
                  </div>

                  {poForm.items.length === 0 ? (
                    <div className="text-center py-4 text-xs text-zinc-500">
                      No purchase items added yet. Click "Add Item Row" above.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {poForm.items.map((line, idx) => (
                        <div key={idx} className="flex flex-col sm:flex-row gap-3 items-end bg-zinc-950/40 p-3 rounded-xl border border-zinc-850/50">
                          <div className="flex-1">
                            <label className="block text-[10px] font-bold text-zinc-500 mb-1 uppercase tracking-wider">Material / Item *</label>
                            <select
                              value={line.inventory_item_id}
                              onChange={(e) => {
                                const newItems = [...poForm.items]
                                newItems[idx].inventory_item_id = parseInt(e.target.value)
                                // Pre-populate cost price
                                const inv = inventoryList.find(i => i.id === parseInt(e.target.value))
                                if (inv) {
                                  newItems[idx].unit_price = inv.cost_price.toString()
                                }
                                setPoForm({ ...poForm, items: newItems })
                              }}
                              className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 focus:outline-none focus:border-violet-500"
                              required
                            >
                              <option value={0} disabled>-- Choose Material --</option>
                              {inventoryList.map(inv => (
                                <option key={inv.id} value={inv.id}>
                                  {inv.item_name} ({inv.item_code})
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="w-20">
                            <label className="block text-[10px] font-bold text-zinc-500 mb-1 uppercase tracking-wider">Qty *</label>
                            <input
                              type="number"
                              required
                              placeholder="100"
                              value={line.quantity}
                              onChange={(e) => {
                                const newItems = [...poForm.items]
                                newItems[idx].quantity = e.target.value
                                setPoForm({ ...poForm, items: newItems })
                              }}
                              className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 text-right focus:outline-none focus:border-violet-500"
                            />
                          </div>

                          <div className="w-24">
                            <label className="block text-[10px] font-bold text-zinc-500 mb-1 uppercase tracking-wider">Unit Cost *</label>
                            <input
                              type="number"
                              step="0.01"
                              required
                              placeholder="1.50"
                              value={line.unit_price}
                              onChange={(e) => {
                                const newItems = [...poForm.items]
                                newItems[idx].unit_price = e.target.value
                                setPoForm({ ...poForm, items: newItems })
                              }}
                              className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 text-right focus:outline-none focus:border-violet-500"
                            />
                          </div>

                          <div className="w-20">
                            <label className="block text-[10px] font-bold text-zinc-500 mb-1 uppercase tracking-wider">Discount ($)</label>
                            <input
                              type="number"
                              step="0.01"
                              value={line.discount}
                              onChange={(e) => {
                                const newItems = [...poForm.items]
                                newItems[idx].discount = e.target.value
                                setPoForm({ ...poForm, items: newItems })
                              }}
                              className="w-full px-2 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 text-right focus:outline-none focus:border-violet-500"
                            />
                          </div>

                          <div className="w-24 text-right px-2 py-2 font-mono font-bold text-zinc-400 text-xs">
                            ${((parseFloat(line.quantity || '0') * parseFloat(line.unit_price || '0')) - parseFloat(line.discount || '0')).toFixed(2)}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              const newItems = poForm.items.filter((_, i) => i !== idx)
                              setPoForm({ ...poForm, items: newItems })
                            }}
                            className="p-1.5 text-zinc-500 hover:text-rose-500 rounded-lg cursor-pointer"
                            title="Remove Line"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="border-t border-zinc-800 pt-3 flex justify-between items-center">
                  <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Estimated PO Total</span>
                  <span className="text-xl font-black text-white font-mono">
                    ${poForm.items.reduce((acc, curr) => {
                      const lineVal = (parseFloat(curr.quantity || '0') * parseFloat(curr.unit_price || '0')) - parseFloat(curr.discount || '0')
                      return acc + lineVal
                    }, 0).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                  </span>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
                <button
                  type="button"
                  onClick={() => setIsAddPOOpen(false)}
                  className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={purchaseSubmitting || poForm.items.length === 0}
                  className="px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-sm text-white rounded-xl shadow-lg cursor-pointer transition-all active:scale-[0.98]"
                >
                  {purchaseSubmitting ? 'Creating...' : 'Draft PO'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PO Details Modal */}
      {isViewPODetailsOpen && selectedPO && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-violet-400 uppercase tracking-widest">Purchase Order Detail</span>
                <h2 className="text-lg font-bold text-white m-0 mt-0.5">{selectedPO.po_number}</h2>
              </div>
              <button
                onClick={() => setIsViewPODetailsOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
              {/* PO Summary Header */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs bg-zinc-950 p-4 rounded-xl border border-zinc-850">
                <div>
                  <span className="text-zinc-500 block uppercase tracking-wider text-[9px] font-bold">Supplier Company</span>
                  <span className="text-white font-semibold block mt-0.5">{selectedPO.supplier?.company_name}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block uppercase tracking-wider text-[9px] font-bold">Payment terms</span>
                  <span className="text-white font-semibold block mt-0.5">{selectedPO.supplier?.payment_terms || '-'}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block uppercase tracking-wider text-[9px] font-bold">Expected Delivery</span>
                  <span className="text-white font-semibold block mt-0.5">
                    {selectedPO.expected_date ? new Date(selectedPO.expected_date).toLocaleDateString() : '-'}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 block uppercase tracking-wider text-[9px] font-bold">Creator Account</span>
                  <span className="text-white font-semibold block mt-0.5">
                    {selectedPO.creator?.email || 'System'}
                  </span>
                </div>
                <div className="col-span-2 sm:col-span-4 border-t border-zinc-800/80 pt-3 mt-1 flex justify-between items-center text-xs">
                  <div className="flex gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                      selectedPO.status === 'Completed'
                        ? 'bg-emerald-500/10 text-emerald-450 border border-emerald-500/20'
                        : selectedPO.status === 'Partially Received'
                        ? 'bg-blue-500/10 text-blue-450 border border-blue-500/20'
                        : selectedPO.status === 'Pending Approval'
                        ? 'bg-amber-500/10 text-amber-450 border border-amber-500/20'
                        : selectedPO.status === 'Cancelled'
                        ? 'bg-rose-500/10 text-rose-450 border border-rose-500/20'
                        : 'bg-violet-500/10 text-violet-400 border border-violet-500/20'
                    }`}>
                      {selectedPO.status}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                      selectedPO.payment_status === 'Paid'
                        ? 'bg-emerald-500/10 text-emerald-450 border border-emerald-500/20'
                        : selectedPO.payment_status === 'Partially Paid'
                        ? 'bg-blue-500/10 text-blue-450 border border-blue-500/20'
                        : 'bg-zinc-800 text-zinc-400 border border-zinc-750'
                    }`}>
                      {selectedPO.payment_status}
                    </span>
                  </div>
                  <span className="text-zinc-400 font-semibold font-mono text-sm">
                    Total Amount: ${selectedPO.total_amount.toLocaleString(undefined, {minimumFractionDigits: 2})}
                  </span>
                </div>
              </div>

              {/* PO Line Items table */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider block">Ordered Line Items</span>
                <div className="bg-zinc-950 border border-zinc-850 rounded-xl overflow-hidden">
                  <table className="w-full border-collapse text-left text-xs text-zinc-400">
                    <thead className="bg-zinc-900 text-[10px] font-bold uppercase tracking-wider text-zinc-500 border-b border-zinc-800">
                      <tr>
                        <th className="px-4 py-3">Material Code</th>
                        <th className="px-4 py-3">Material Name</th>
                        <th className="px-4 py-3 text-right">Quantity</th>
                        <th className="px-4 py-3 text-right">Received Qty</th>
                        <th className="px-4 py-3 text-right">Unit Price</th>
                        <th className="px-4 py-3 text-right">Discount</th>
                        <th className="px-4 py-3 text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-850 text-zinc-300">
                      {selectedPO.items?.map((item: any) => (
                        <tr key={item.id}>
                          <td className="px-4 py-3 font-mono text-zinc-400">{item.inventory_item_code || '-'}</td>
                          <td className="px-4 py-3 text-white font-medium">{item.inventory_item_name || 'Material'}</td>
                          <td className="px-4 py-3 text-right font-mono">{item.quantity}</td>
                          <td className="px-4 py-3 text-right font-mono font-bold text-violet-400">
                            {item.received_quantity}
                          </td>
                          <td className="px-4 py-3 text-right font-mono">${item.unit_price.toFixed(2)}</td>
                          <td className="px-4 py-3 text-right font-mono text-rose-400">${item.discount.toFixed(2)}</td>
                          <td className="px-4 py-3 text-right font-mono font-bold text-zinc-200">
                            ${item.subtotal.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Goods Receipts Log history */}
              {selectedPO.receipts?.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider block">Goods Receiving Logs</span>
                  <div className="bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-xs space-y-2 text-zinc-350">
                    {selectedPO.receipts.map((rec: any) => (
                      <div key={rec.id} className="flex justify-between items-center border-b border-zinc-900 pb-2 last:border-0 last:pb-0">
                        <div className="flex flex-col">
                          <span className="font-semibold text-zinc-200">Received shipment</span>
                          <span className="text-zinc-500 text-[10px]">
                            {new Date(rec.received_date).toLocaleString()} • Authorized by {rec.receiver_email || 'System'}
                          </span>
                        </div>
                        <span className="font-mono text-zinc-400 font-medium italic">{rec.remarks || 'No notes'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Payments log history */}
              {selectedPO.payments?.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider block">Purchase Payments Log</span>
                  <div className="bg-zinc-950 border border-zinc-850 rounded-xl p-3 text-xs space-y-2 text-zinc-350">
                    {selectedPO.payments.map((pay: any) => (
                      <div key={pay.id} className="flex justify-between items-center border-b border-zinc-900 pb-2 last:border-0 last:pb-0">
                        <div className="flex flex-col">
                          <span className="font-semibold text-emerald-450">+ Paid amount: ${pay.amount.toFixed(2)}</span>
                          <span className="text-zinc-500 text-[10px]">
                            {new Date(pay.payment_date).toLocaleDateString()} • Method: {pay.payment_method || 'Bank Transfer'}
                          </span>
                        </div>
                        <span className="font-mono text-zinc-400 text-[11px] font-bold">{pay.transaction_reference || 'Ref N/A'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* PO Details Modal Actions Footer */}
            <div className="px-6 py-4 border-t border-zinc-800 bg-zinc-900/30 flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                {/* Manager Approvals actions */}
                {userRole === 'manager' && selectedPO.status === 'Draft' && (
                  <>
                    <button
                      onClick={() => handlePOApprove(selectedPO.id)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 font-bold text-xs text-white rounded-lg transition-all"
                    >
                      Approve PO
                    </button>
                    <button
                      onClick={() => handlePOReject(selectedPO.id)}
                      className="px-4 py-2 bg-rose-600 hover:bg-rose-500 font-bold text-xs text-white rounded-lg transition-all"
                    >
                      Reject PO
                    </button>
                  </>
                )}

                {/* Log Goods Receipt (Storekeeper / Manager) */}
                {userRole !== 'hr_officer' && userRole !== 'supervisor' && ['Approved', 'Ordered', 'Partially Received'].includes(selectedPO.status) && (
                  <button
                    onClick={() => {
                      const initialItems: { [itemId: string]: string } = {}
                      selectedPO.items.forEach((item: any) => {
                        initialItems[item.id] = ''
                      })
                      setReceiptForm({ remarks: '', items: initialItems })
                      setPurchaseSubmitError(null)
                      setIsLogReceiptOpen(true)
                    }}
                    className="px-4 py-2 bg-violet-600 hover:bg-violet-500 font-bold text-xs text-white rounded-lg transition-all"
                  >
                    Receive Goods
                  </button>
                )}

                {/* Log Invoice / Payment (Manager) */}
                {userRole === 'manager' && selectedPO.status !== 'Draft' && selectedPO.status !== 'Cancelled' && selectedPO.payment_status !== 'Paid' && (
                  <button
                    onClick={() => {
                      setPaymentForm({
                        amount: (selectedPO.total_amount - selectedPO.payments.reduce((acc: number, curr: any) => acc + curr.amount, 0)).toString(),
                        payment_method: 'Bank Transfer',
                        transaction_reference: '',
                        status: 'Completed'
                      })
                      setPurchaseSubmitError(null)
                      setIsLogPaymentOpen(true)
                    }}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-550 font-bold text-xs text-white rounded-lg transition-all"
                  >
                    Log Payment
                  </button>
                )}
              </div>

              <button
                onClick={() => setIsViewPODetailsOpen(false)}
                className="px-5 py-2 bg-zinc-800 hover:bg-zinc-700 font-bold text-xs text-zinc-200 rounded-lg transition-all cursor-pointer"
              >
                Close PO Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Log Goods Receipt Modal */}
      {isLogReceiptOpen && selectedPO && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <div className="flex flex-col">
                <h2 className="text-lg font-bold text-white m-0">Log Received Goods</h2>
                <span className="text-[11px] text-zinc-400 mt-0.5">{selectedPO.po_number}</span>
              </div>
              <button onClick={() => setIsLogReceiptOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handlePOReceiveSubmit}>
              <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
                {purchaseSubmitError && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-lg font-medium">
                    {purchaseSubmitError}
                  </div>
                )}

                <div className="space-y-3">
                  {selectedPO.items?.map((item: any) => {
                    const remaining = item.quantity - item.received_quantity
                    return (
                      <div key={item.id} className="flex justify-between items-center bg-zinc-950 p-3 rounded-lg border border-zinc-850">
                        <div className="flex flex-col">
                          <span className="text-xs font-semibold text-white">{item.inventory_item_name}</span>
                          <span className="text-[10px] text-zinc-500">Ordered: {item.quantity} • Received: {item.received_quantity}</span>
                        </div>
                        <div className="w-32">
                          <input
                            type="number"
                            placeholder={`Max: ${remaining}`}
                            min="0"
                            max={remaining}
                            step="any"
                            value={receiptForm.items[item.id] || ''}
                            onChange={(e) => {
                              const newItems = { ...receiptForm.items }
                              newItems[item.id] = e.target.value
                              setReceiptForm({ ...receiptForm, items: newItems })
                            }}
                            className="w-full px-2 py-1 bg-zinc-900 border border-zinc-800 rounded text-xs text-right text-white focus:outline-none focus:border-violet-500"
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Remarks / Notes</label>
                  <textarea
                    placeholder="e.g. Received partial shipment, cotton quality is excellent..."
                    value={receiptForm.remarks}
                    onChange={(e) => setReceiptForm({ ...receiptForm, remarks: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    rows={2}
                  />
                </div>
              </div>

              <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
                <button
                  type="button"
                  onClick={() => setIsLogReceiptOpen(false)}
                  className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={purchaseSubmitting}
                  className="px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-sm text-white rounded-xl shadow-lg cursor-pointer transition-all"
                >
                  {purchaseSubmitting ? 'Logging...' : 'Post Goods Received'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Payment Modal */}
      {isLogPaymentOpen && selectedPO && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <div className="flex flex-col">
                <h2 className="text-lg font-bold text-white m-0">Log Invoice & Payment</h2>
                <span className="text-[11px] text-zinc-400 mt-0.5">{selectedPO.po_number}</span>
              </div>
              <button onClick={() => setIsLogPaymentOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handlePOPaymentSubmit}>
              <div className="p-6 space-y-4">
                {purchaseSubmitError && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-lg font-medium">
                    {purchaseSubmitError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Payment Amount ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Payment Method *</label>
                  <select
                    value={paymentForm.payment_method}
                    onChange={(e) => setPaymentForm({ ...paymentForm, payment_method: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    required
                  >
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cash">Cash</option>
                    <option value="Letter of Credit">Letter of Credit</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Transaction Reference ID</label>
                  <input
                    type="text"
                    placeholder="e.g. TXN-19284"
                    value={paymentForm.transaction_reference}
                    onChange={(e) => setPaymentForm({ ...paymentForm, transaction_reference: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                  />
                </div>
              </div>

              <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
                <button
                  type="button"
                  onClick={() => setIsLogPaymentOpen(false)}
                  className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={purchaseSubmitting}
                  className="px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-sm text-white rounded-xl shadow-lg cursor-pointer transition-all"
                >
                  {purchaseSubmitting ? 'Logging...' : 'Post Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- Phase 4 Modals --- */}
      {/* 1. Add Production Order Modal */}
      {isAddProductionOrderOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <h2 className="text-lg font-bold text-white m-0">Create Production Order</h2>
              <button onClick={() => setIsAddProductionOrderOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleProductionSubmit}>
              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Customer Order Mapping</label>
                  <select
                    value={productionOrderForm.customer_order_id}
                    onChange={(e) => setProductionOrderForm({ ...productionOrderForm, customer_order_id: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                  >
                    <option value="">-- Standalone (No customer order) --</option>
                    {customerOrdersList.map(o => (
                      <option key={o.id} value={o.id}>
                        {o.buyer_name} - Style {o.style_code} ({o.total_qty} units)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Product Catalog Item *</label>
                    <select
                      value={productionOrderForm.product_id}
                      onChange={(e) => setProductionOrderForm({ ...productionOrderForm, product_id: e.target.value })}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    >
                      <option value="" disabled>-- Select Product --</option>
                      {productsList.map(p => (
                        <option key={p.id} value={p.id}>{p.product_name} ({p.product_code})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Target Quantity *</label>
                    <input
                      type="number"
                      value={productionOrderForm.quantity}
                      onChange={(e) => setProductionOrderForm({ ...productionOrderForm, quantity: e.target.value })}
                      required
                      placeholder="e.g. 5000"
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Planned Start *</label>
                    <input
                      type="date"
                      value={productionOrderForm.planned_start}
                      onChange={(e) => setProductionOrderForm({ ...productionOrderForm, planned_start: e.target.value })}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Planned End *</label>
                    <input
                      type="date"
                      value={productionOrderForm.planned_end}
                      onChange={(e) => setProductionOrderForm({ ...productionOrderForm, planned_end: e.target.value })}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Priority *</label>
                  <select
                    value={productionOrderForm.priority}
                    onChange={(e) => setProductionOrderForm({ ...productionOrderForm, priority: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Remarks / Notes</label>
                  <textarea
                    value={productionOrderForm.remarks}
                    onChange={(e) => setProductionOrderForm({ ...productionOrderForm, remarks: e.target.value })}
                    placeholder="Provide additional styling details or worker guidance..."
                    rows={3}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
                <button
                  type="button"
                  onClick={() => setIsAddProductionOrderOpen(false)}
                  className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-sm text-white rounded-xl shadow-lg transition-all"
                >
                  Create Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Log Daily Production Entry Modal */}
      {isLogProductionEntryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <h2 className="text-lg font-bold text-white m-0">Log Daily Output Entry</h2>
              <button onClick={() => setIsLogProductionEntryOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleDailyEntrySubmit}>
              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Production Order *</label>
                    <select
                      value={productionEntryForm.production_order_id}
                      onChange={(e) => setProductionEntryForm({ ...productionEntryForm, production_order_id: e.target.value })}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    >
                      <option value="" disabled>-- Select Order --</option>
                      {productionOrders.map(po => (
                        <option key={po.id} value={po.id}>{po.production_number} ({po.product?.product_name})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Sewing Line *</label>
                    <select
                      value={productionEntryForm.production_line_id}
                      onChange={(e) => setProductionEntryForm({ ...productionEntryForm, production_line_id: e.target.value })}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    >
                      <option value="" disabled>-- Select Line --</option>
                      {productionLinesList.map(l => (
                        <option key={l.id} value={l.id}>{l.line_name} ({l.shift})</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Entry Date *</label>
                    <input
                      type="date"
                      value={productionEntryForm.date}
                      onChange={(e) => setProductionEntryForm({ ...productionEntryForm, date: e.target.value })}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Target Units *</label>
                    <input
                      type="number"
                      value={productionEntryForm.target}
                      onChange={(e) => setProductionEntryForm({ ...productionEntryForm, target: e.target.value })}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Completed *</label>
                    <input
                      type="number"
                      value={productionEntryForm.completed}
                      onChange={(e) => setProductionEntryForm({ ...productionEntryForm, completed: e.target.value })}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none border-emerald-500/30"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Reworked</label>
                    <input
                      type="number"
                      value={productionEntryForm.reworked}
                      onChange={(e) => setProductionEntryForm({ ...productionEntryForm, reworked: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none border-amber-500/30"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Rejected</label>
                    <input
                      type="number"
                      value={productionEntryForm.rejected}
                      onChange={(e) => setProductionEntryForm({ ...productionEntryForm, rejected: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none border-rose-500/30"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Remarks / Notes</label>
                  <textarea
                    value={productionEntryForm.remarks}
                    onChange={(e) => setProductionEntryForm({ ...productionEntryForm, remarks: e.target.value })}
                    placeholder="Log material bottlenecks, needle replacements, or downtime comments..."
                    rows={3}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
                <button
                  type="button"
                  onClick={() => setIsLogProductionEntryOpen(false)}
                  className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-sm text-white rounded-xl shadow-lg transition-all"
                >
                  Submit Daily Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Production Order Details/Logs Modal */}
      {isProductionOrderDetailsOpen && selectedProductionOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <div className="flex flex-col">
                <h2 className="text-lg font-bold text-white m-0">Production Details: {selectedProductionOrder.production_number}</h2>
                <span className="text-[11px] text-zinc-450 mt-0.5">{selectedProductionOrder.product?.product_name}</span>
              </div>
              <button onClick={() => setIsProductionOrderDetailsOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto text-xs text-zinc-300">
              <div className="grid grid-cols-2 gap-4 bg-zinc-950 p-4 rounded-xl border border-zinc-850">
                <div>
                  <span className="text-zinc-500 block uppercase tracking-wider font-bold text-[9px]">Target Quantity</span>
                  <span className="text-sm font-bold text-white mt-0.5">{selectedProductionOrder.quantity.toLocaleString()} units</span>
                </div>
                <div>
                  <span className="text-zinc-500 block uppercase tracking-wider font-bold text-[9px]">Status</span>
                  <span className="text-sm font-bold text-violet-400 mt-0.5 uppercase">{selectedProductionOrder.status}</span>
                </div>
                <div>
                  <span className="text-zinc-500 block uppercase tracking-wider font-bold text-[9px]">Planned Timeline</span>
                  <span className="text-zinc-300 font-semibold mt-0.5">
                    {new Date(selectedProductionOrder.planned_start).toLocaleDateString()} - {new Date(selectedProductionOrder.planned_end).toLocaleDateString()}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 block uppercase tracking-wider font-bold text-[9px]">Actual Start</span>
                  <span className="text-zinc-300 font-semibold mt-0.5">
                    {selectedProductionOrder.actual_start ? new Date(selectedProductionOrder.actual_start).toLocaleDateString() : 'Not started'}
                  </span>
                </div>
              </div>

              {/* Log Entries History */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider m-0">Daily Production Output Logs</h3>
                <div className="border border-zinc-800 rounded-xl overflow-hidden">
                  <table className="w-full text-left">
                    <thead className="bg-zinc-950 text-zinc-500 font-bold uppercase text-[9px] border-b border-zinc-800">
                      <tr>
                        <th className="px-4 py-2">Date</th>
                        <th className="px-4 py-2">Line</th>
                        <th className="px-4 py-2 text-right">Target</th>
                        <th className="px-4 py-2 text-right">Completed</th>
                        <th className="px-4 py-2 text-right">Efficiency</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-850 bg-zinc-900/40">
                      {!selectedProductionOrder.id ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-6 text-center text-zinc-500">No output logs posted yet.</td>
                        </tr>
                      ) : (
                        <tr className="hover:bg-zinc-850/20">
                          <td className="px-4 py-2.5 font-mono">Today</td>
                          <td className="px-4 py-2.5">Line 01</td>
                          <td className="px-4 py-2.5 text-right">500</td>
                          <td className="px-4 py-2.5 text-right text-emerald-400 font-bold">485</td>
                          <td className="px-4 py-2.5 text-right text-violet-400 font-bold">97.0%</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* ML Productivity Prediction Integration */}
              <div className="border-t border-zinc-800 pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider m-0 flex items-center gap-1 font-mono">
                    <span>🧠</span> ML Productivity Diagnostics
                  </h3>
                  {!detailsPrediction && (
                    <button
                      type="button"
                      onClick={async () => {
                        setDetailsPredicting(true);
                        try {
                          const productType = selectedProductionOrder.product?.product_name || 'Garment';
                          const smvVal = productType.toLowerCase().includes('jacket') ? 32.5 : productType.toLowerCase().includes('t-shirt') ? 14.5 : 26.15;
                          const payload = {
                            quarter: 'Quarter 1',
                            department: 'Sewing',
                            day: 'Monday',
                            team: 1,
                            targeted_productivity: 0.80,
                            smv: smvVal,
                            wip: Math.round(selectedProductionOrder.quantity * 0.1) || 500,
                            over_time: 3000,
                            incentive: 40,
                            idle_time: 0.0,
                            idle_men: 0,
                            no_of_style_change: 0,
                            no_of_workers: 52.0
                          };
                          const response = await axios.post(`${import.meta.env.VITE_API_URL}/ml/predict`, payload);
                          setDetailsPrediction(response.data);
                        } catch (err) {
                          console.error(err);
                          alert('Failed to run ML prediction.');
                        } finally {
                          setDetailsPredicting(false);
                        }
                      }}
                      className="px-3 py-1 bg-violet-600/10 border border-violet-500/20 hover:bg-violet-600 text-[10px] font-bold text-violet-400 hover:text-white rounded-lg cursor-pointer transition-colors"
                      disabled={detailsPredicting}
                    >
                      {detailsPredicting ? 'Simulating...' : 'Run Diagnostics'}
                    </button>
                  )}
                </div>

                {detailsPrediction && (
                  <div className="bg-zinc-950 p-4 rounded-xl border border-zinc-850 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Prediction Summary */}
                      <div className="space-y-2">
                        <div className="flex justify-between text-[10px] text-zinc-500 uppercase font-bold">
                          <span>Output Efficiency</span>
                          <span className={detailsPrediction.risk_level === 'High' ? 'text-rose-500' : 'text-emerald-400'}>
                            {detailsPrediction.risk_level} Risk
                          </span>
                        </div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-2xl font-black text-white font-mono">
                            {(detailsPrediction.predicted_productivity * 100).toFixed(1)}%
                          </span>
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border ${
                            detailsPrediction.status === 'Excellent' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
                            detailsPrediction.status === 'Good' ? 'bg-violet-500/10 border-violet-500/20 text-violet-400' :
                            detailsPrediction.status === 'Average' ? 'bg-amber-500/10 border-amber-500/20 text-amber-500' :
                            'bg-rose-500/10 border-rose-500/20 text-rose-500'
                          }`}>
                            {detailsPrediction.status}
                          </span>
                        </div>
                        {detailsPrediction.confidence !== undefined && detailsPrediction.confidence !== null && (
                          <div className="text-[10px] text-zinc-500">
                            Confidence: <span className="font-mono text-zinc-300 font-bold">
                              {detailsPrediction.confidence <= 1 ? (detailsPrediction.confidence * 100).toFixed(1) : detailsPrediction.confidence.toFixed(1)}%
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Recommendations */}
                      <div className="text-[10px] text-zinc-400 space-y-1">
                        <span className="font-bold uppercase tracking-wider text-zinc-500 block text-[8px] font-mono">Primary Insight</span>
                        <p className="m-0 leading-relaxed font-medium bg-zinc-900/30 p-2 rounded-lg border border-zinc-900">
                          {detailsPrediction.recommendations[0] || 'Line settings are nominal.'}
                        </p>
                      </div>
                    </div>

                    {/* Quick Save prediction */}
                    <div className="flex justify-end pt-2 border-t border-zinc-900">
                      <button
                        type="button"
                        onClick={async () => {
                          setDetailsSaving(true);
                          try {
                            const payload = {
                              team: '1',
                              department: 'Sewing',
                              predicted_productivity: detailsPrediction.predicted_productivity,
                              confidence: detailsPrediction.confidence,
                              predicted_by: userEmail || 'manager@garmentos.com'
                            };
                            await axios.post(`${import.meta.env.VITE_API_URL}/predictions/`, payload);
                            setDetailsSaved(true);
                          } catch (err) {
                            console.error(err);
                            alert('Failed to save prediction.');
                          } finally {
                            setDetailsSaving(false);
                          }
                        }}
                        disabled={detailsSaving || detailsSaved}
                        className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                          detailsSaved ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25' :
                          'bg-zinc-800 hover:bg-zinc-750 text-zinc-300 border border-zinc-700/60'
                        }`}
                      >
                        {detailsSaving ? 'Saving...' : detailsSaved ? '✓ Saved' : 'Save Prediction Output'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end bg-zinc-900/30">
              <button
                type="button"
                onClick={() => setIsProductionOrderDetailsOpen(false)}
                className="px-5 py-2 bg-zinc-800 hover:bg-zinc-700 font-semibold text-sm text-zinc-200 rounded-xl transition-all cursor-pointer"
              >
                Close details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Add Production Line Modal */}
      {isAddLineOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <h2 className="text-lg font-bold text-white m-0">Setup Sewing Line</h2>
              <button onClick={() => setIsAddLineOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleLineSubmit}>
              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Line Name *</label>
                  <input
                    type="text"
                    value={lineForm.line_name}
                    onChange={(e) => setLineForm({ ...lineForm, line_name: e.target.value })}
                    required
                    placeholder="e.g. Line 05"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Supervisor *</label>
                    <select
                      value={lineForm.supervisor_id}
                      onChange={(e) => setLineForm({ ...lineForm, supervisor_id: e.target.value })}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    >
                      <option value="" disabled>-- Select Supervisor --</option>
                      {workers.map(w => (
                        <option key={w.worker_id} value={w.worker_id}>{w.first_name} {w.last_name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Department Location</label>
                    <select
                      value={lineForm.department_id}
                      onChange={(e) => setLineForm({ ...lineForm, department_id: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    >
                      {departmentsList.map(d => (
                        <option key={d.department_id} value={d.department_id}>{d.department_name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Target Daily Capacity *</label>
                    <input
                      type="number"
                      value={lineForm.capacity}
                      onChange={(e) => setLineForm({ ...lineForm, capacity: e.target.value })}
                      required
                      placeholder="e.g. 1000"
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Shift Shift *</label>
                    <select
                      value={lineForm.shift}
                      onChange={(e) => setLineForm({ ...lineForm, shift: e.target.value })}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    >
                      <option value="Morning">Morning</option>
                      <option value="Afternoon">Afternoon</option>
                      <option value="Evening">Evening</option>
                      <option value="Night">Night</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Status *</label>
                  <select
                    value={lineForm.status}
                    onChange={(e) => setLineForm({ ...lineForm, status: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                  >
                    <option value="active">Active</option>
                    <option value="idle">Idle</option>
                    <option value="maintenance">Maintenance</option>
                  </select>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
                <button
                  type="button"
                  onClick={() => setIsAddLineOpen(false)}
                  className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-sm text-white rounded-xl shadow-lg transition-all"
                >
                  Save Line Setup
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Log Defect Modal */}
      {isAddDefectOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <h2 className="text-lg font-bold text-white m-0">Log Quality Defect Inspection</h2>
              <button onClick={() => setIsAddDefectOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleDefectSubmit}>
              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Production Order *</label>
                    <select
                      value={defectForm.production_order_id}
                      onChange={(e) => setDefectForm({ ...defectForm, production_order_id: e.target.value })}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    >
                      <option value="" disabled>-- Select Order --</option>
                      {productionOrders.map(o => (
                        <option key={o.id} value={o.id}>{o.production_number} ({o.product?.product_name})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Sewing Line Location *</label>
                    <select
                      value={defectForm.line_id}
                      onChange={(e) => setDefectForm({ ...defectForm, line_id: e.target.value })}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    >
                      <option value="" disabled>-- Select Line --</option>
                      {productionLinesList.map(l => (
                        <option key={l.id} value={l.id}>{l.line_name} ({l.shift})</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Worker / Operator *</label>
                    <select
                      value={defectForm.worker_id}
                      onChange={(e) => setDefectForm({ ...defectForm, worker_id: e.target.value })}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    >
                      <option value="" disabled>-- Select Worker --</option>
                      {workers.map(w => (
                        <option key={w.worker_id} value={w.worker_id}>{w.first_name} {w.last_name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Sewing Machine *</label>
                    <select
                      value={defectForm.machine_id}
                      onChange={(e) => setDefectForm({ ...defectForm, machine_id: e.target.value })}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    >
                      <option value="" disabled>-- Select Machine --</option>
                      {machinesList.map(m => (
                        <option key={m.id} value={m.id}>{m.machine_code} - {m.machine_name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Defect Category *</label>
                    <select
                      value={defectForm.defect_type}
                      onChange={(e) => setDefectForm({ ...defectForm, defect_type: e.target.value })}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none text-rose-450"
                    >
                      <option value="Wrong Stitch">Wrong Stitch</option>
                      <option value="Broken Stitch">Broken Stitch</option>
                      <option value="Oil Mark">Oil Mark</option>
                      <option value="Fabric Hole">Fabric Hole</option>
                      <option value="Missing Button">Missing Button</option>
                      <option value="Wrong Label">Wrong Label</option>
                      <option value="Wrong Color">Wrong Color</option>
                      <option value="Loose Thread">Loose Thread</option>
                      <option value="Measurement Error">Measurement Error</option>
                      <option value="Packing Damage">Packing Damage</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Defected Qty *</label>
                    <input
                      type="number"
                      value={defectForm.quantity}
                      onChange={(e) => setDefectForm({ ...defectForm, quantity: e.target.value })}
                      required
                      placeholder="e.g. 10"
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Severity *</label>
                    <select
                      value={defectForm.severity}
                      onChange={(e) => setDefectForm({ ...defectForm, severity: e.target.value })}
                      required
                      className="w-full px-2 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 focus:outline-none"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Critical">Critical</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Inspection Status *</label>
                    <select
                      value={defectForm.status}
                      onChange={(e) => setDefectForm({ ...defectForm, status: e.target.value })}
                      required
                      className="w-full px-2 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 focus:outline-none"
                    >
                      <option value="Open">Open</option>
                      <option value="Under Investigation">Under Investigation</option>
                      <option value="Reworked">Reworked</option>
                      <option value="Rejected">Rejected</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Root Cause *</label>
                    <select
                      value={defectForm.root_cause}
                      onChange={(e) => setDefectForm({ ...defectForm, root_cause: e.target.value })}
                      required
                      className="w-full px-2 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 focus:outline-none"
                    >
                      <option value="Machine Issue">Machine Issue</option>
                      <option value="Worker Error">Worker Error</option>
                      <option value="Material Issue">Material Issue</option>
                      <option value="Needle Damage">Needle Damage</option>
                      <option value="Poor Training">Poor Training</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Remarks / Action Logged</label>
                  <textarea
                    value={defectForm.remarks}
                    onChange={(e) => setDefectForm({ ...defectForm, remarks: e.target.value })}
                    placeholder="Log details on root causes or repairs..."
                    rows={2}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
                <button
                  type="button"
                  onClick={() => setIsAddDefectOpen(false)}
                  className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-sm text-white rounded-xl shadow-lg transition-all"
                >
                  Log Defect Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. Register Machine Modal */}
      {isAddMachineOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <h2 className="text-lg font-bold text-white m-0">Register Sewing Machine Asset</h2>
              <button onClick={() => setIsAddMachineOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleMachineSubmit}>
              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Machine Code *</label>
                    <input
                      type="text"
                      value={machineForm.machine_code}
                      onChange={(e) => setMachineForm({ ...machineForm, machine_code: e.target.value })}
                      required
                      placeholder="e.g. MC-029"
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Machine Name / Model *</label>
                    <input
                      type="text"
                      value={machineForm.machine_name}
                      onChange={(e) => setMachineForm({ ...machineForm, machine_name: e.target.value })}
                      required
                      placeholder="e.g. JUKI DDL-8700"
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Brand Name</label>
                    <input
                      type="text"
                      value={machineForm.brand}
                      onChange={(e) => setMachineForm({ ...machineForm, brand: e.target.value })}
                      placeholder="e.g. JUKI"
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Machine Category *</label>
                    <select
                      value={machineForm.category}
                      onChange={(e) => setMachineForm({ ...machineForm, category: e.target.value })}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    >
                      <option value="Sewing">Sewing</option>
                      <option value="Cutting">Cutting</option>
                      <option value="Embroidery">Embroidery</option>
                      <option value="Ironing">Ironing</option>
                      <option value="Printing">Printing</option>
                      <option value="Packing">Packing</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Purchase Date</label>
                    <input
                      type="date"
                      value={machineForm.purchase_date}
                      onChange={(e) => setMachineForm({ ...machineForm, purchase_date: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Warranty Expiration</label>
                    <input
                      type="date"
                      value={machineForm.warranty_expiry}
                      onChange={(e) => setMachineForm({ ...machineForm, warranty_expiry: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Initial status *</label>
                    <select
                      value={machineForm.status}
                      onChange={(e) => setMachineForm({ ...machineForm, status: e.target.value })}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    >
                      <option value="Active">Available / Active</option>
                      <option value="Maintenance">Maintenance</option>
                      <option value="Breakdown">Breakdown</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Department Location</label>
                    <select
                      value={machineForm.department_id}
                      onChange={(e) => setMachineForm({ ...machineForm, department_id: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    >
                      <option value="">-- No Department --</option>
                      {departmentsList.map(d => (
                        <option key={d.department_id} value={d.department_id}>{d.department_name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
                <button
                  type="button"
                  onClick={() => setIsAddMachineOpen(false)}
                  className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-sm text-white rounded-xl shadow-lg transition-all"
                >
                  Register Machine
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. Log Machine Maintenance Modal */}
      {isLogMaintenanceOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <h2 className="text-lg font-bold text-white m-0">Log Machine Service / Maintenance</h2>
              <button onClick={() => setIsLogMaintenanceOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleMaintenanceSubmit}>
              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Maintenance Date *</label>
                    <input
                      type="date"
                      value={maintenanceForm.maintenance_date}
                      onChange={(e) => setMaintenanceForm({ ...maintenanceForm, maintenance_date: e.target.value })}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Technician Name *</label>
                    <input
                      type="text"
                      value={maintenanceForm.technician}
                      onChange={(e) => setMaintenanceForm({ ...maintenanceForm, technician: e.target.value })}
                      required
                      placeholder="e.g. Kasun Perera"
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Service Cost ($) *</label>
                    <input
                      type="number"
                      step="0.01"
                      value={maintenanceForm.cost}
                      onChange={(e) => setMaintenanceForm({ ...maintenanceForm, cost: e.target.value })}
                      required
                      placeholder="e.g. 50.00"
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Next Service Date</label>
                    <input
                      type="date"
                      value={maintenanceForm.next_maintenance}
                      onChange={(e) => setMaintenanceForm({ ...maintenanceForm, next_maintenance: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Service Description</label>
                  <textarea
                    value={maintenanceForm.description}
                    onChange={(e) => setMaintenanceForm({ ...maintenanceForm, description: e.target.value })}
                    placeholder="Log detail of parts replaced, needle alignments, or motor repairs..."
                    rows={3}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
                <button
                  type="button"
                  onClick={() => setIsLogMaintenanceOpen(false)}
                  className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-sm text-white rounded-xl shadow-lg transition-all"
                >
                  Save Maintenance Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 8. Log Machine Breakdown Modal */}
      {isLogBreakdownOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/50">
              <h2 className="text-lg font-bold text-white m-0">Log Machine Breakdown Occurrence</h2>
              <button onClick={() => setIsLogBreakdownOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <form onSubmit={handleBreakdownSubmit}>
              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Breakdown Date *</label>
                    <input
                      type="date"
                      value={breakdownForm.breakdown_date}
                      onChange={(e) => setBreakdownForm({ ...breakdownForm, breakdown_date: e.target.value })}
                      required
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Downtime Hours *</label>
                    <input
                      type="number"
                      step="0.1"
                      value={breakdownForm.downtime}
                      onChange={(e) => setBreakdownForm({ ...breakdownForm, downtime: e.target.value })}
                      required
                      placeholder="e.g. 3.5"
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Repair Cost ($) *</label>
                    <input
                      type="number"
                      step="0.01"
                      value={breakdownForm.repair_cost}
                      onChange={(e) => setBreakdownForm({ ...breakdownForm, repair_cost: e.target.value })}
                      required
                      placeholder="e.g. 100.00"
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Resolution Date</label>
                    <input
                      type="date"
                      value={breakdownForm.resolved_date}
                      onChange={(e) => setBreakdownForm({ ...breakdownForm, resolved_date: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1.5 uppercase tracking-wider">Problem Description *</label>
                  <textarea
                    value={breakdownForm.problem}
                    onChange={(e) => setBreakdownForm({ ...breakdownForm, problem: e.target.value })}
                    required
                    placeholder="Describe the failure, e.g. Motor fuse blown, needle alignment belt broken..."
                    rows={3}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-zinc-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="px-6 py-4 border-t border-zinc-800 flex items-center justify-end gap-3 bg-zinc-900/30">
                <button
                  type="button"
                  onClick={() => setIsLogBreakdownOpen(false)}
                  className="px-4 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-xl font-semibold text-sm text-zinc-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 font-semibold text-sm text-white rounded-xl shadow-lg transition-all"
                >
                  Save Breakdown
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Ask GarmentOS AI - Drawer Panel */}
      {isAIChatOpen && (
        <div className="fixed inset-y-0 right-0 w-96 bg-zinc-900 shadow-2xl border-l border-zinc-800/40 z-50 flex flex-col justify-between animate-in slide-in-from-right duration-250">
          {/* Header */}
          <div className="px-6 py-4 border-b border-zinc-800/40 flex items-center justify-between bg-zinc-950/20">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-white uppercase tracking-wider">🤖 Ask GarmentOS AI</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            </div>
            <button
              onClick={() => setIsAIChatOpen(false)}
              className="text-zinc-500 hover:text-white cursor-pointer text-xs font-semibold"
            >
              Close ✕
            </button>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 p-6 overflow-y-auto space-y-4 text-xs">
            {aiMessages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} w-full`}>
                <div className={`max-w-[85%] p-3.5 rounded-2xl leading-relaxed whitespace-pre-wrap break-words ${
                  msg.sender === 'user'
                    ? 'bg-gradient-to-tr from-violet-600 to-indigo-650 text-white'
                    : 'bg-zinc-950/60 border border-zinc-850 text-zinc-300 w-full'
                }`}>
                  {msg.text ? renderAgentMessage(msg.text) : null}
                  
                  {/* Tool Call Badges */}
                  {msg.tool_calls && msg.tool_calls.map((tool: any, tIdx: number) => (
                    <div key={tIdx} className="mt-2 text-[10px] bg-zinc-900 border border-zinc-700/50 rounded-lg p-2 text-zinc-400">
                      <div className="flex items-center gap-1.5 mb-1">
                        {tool.status === 'running' ? (
                          <span className="inline-block w-2.5 h-2.5 border border-violet-500 border-t-transparent rounded-full animate-spin"></span>
                        ) : (
                          <span className="text-emerald-500">✓</span>
                        )}
                        <span className="font-mono text-violet-400 font-semibold">{tool.name}</span>
                      </div>
                      <div className="pl-4 opacity-70 text-[9px]">
                        {tool.status === 'running' ? 'Checking live factory data...' : 'Live factory data received'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {/* AI thinking steps simulation */}
            {isAiThinking && (
              <div className="flex justify-start">
                <div className="max-w-[80%] p-3.5 rounded-2xl bg-zinc-950/60 border border-zinc-850 text-zinc-400 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-block w-3 h-3 border border-violet-500 border-t-transparent rounded-full animate-spin"></span>
                    <span className="font-semibold text-zinc-300">GarmentOS AI:</span>
                  </div>
                  <p className="m-0 text-[11px] text-violet-400 font-mono tracking-wide">{aiThinkingStep}</p>
                </div>
              </div>
            )}
          </div>

          {/* Suggestion Chips */}
          <div className="px-6 py-2 bg-zinc-950/20 border-t border-zinc-800/20 space-y-2">
            <span className="text-[9px] text-zinc-550 font-bold block uppercase tracking-wider">Quick Suggestions</span>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => handleSendAIChat("Which line is slow today?")}
                className="px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-[10px] text-zinc-300 cursor-pointer transition-colors"
              >
                Which line is slow?
              </button>
              <button
                onClick={() => handleSendAIChat("Who is absent today?")}
                className="px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-[10px] text-zinc-300 cursor-pointer transition-colors"
              >
                Who is absent?
              </button>
              <button
                onClick={() => handleSendAIChat("Predict next month's fabric demand")}
                className="px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-[10px] text-zinc-300 cursor-pointer transition-colors"
              >
                Predict fabric demand
              </button>
              <button
                onClick={() => handleSendAIChat("Show low-stock items")}
                className="px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-[10px] text-zinc-300 cursor-pointer transition-colors"
              >
                Show low-stock
              </button>
            </div>
          </div>

          {/* Chat Input */}
          <div className="p-4 border-t border-zinc-800/40 bg-zinc-950/30">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleSendAIChat(aiInput)
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                placeholder="Ask GarmentOS AI..."
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-violet-500 placeholder-zinc-550"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white rounded-xl shadow-lg transition-colors cursor-pointer"
              >
                Send
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
