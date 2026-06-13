'use client' // re-trigger bundler compilation

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bell,
  Brain,
  Camera,
  Check,
  ClipboardList,
  Download,
  Eye,
  FileText,
  Globe,
  Heart,
  HeartPulse,
  Loader2,
  LogOut,
  Mail,
  Moon,
  Palette,
  Shield,
  Sparkles,
  Sun,
  Trash,
  Trash2,
  UploadCloud,
  User,
  Zap} from 'lucide-react'
import { toast } from 'sonner'

import { useLanguage } from '@/lib/contexts/language-context'
import {
  getMedicalReports,
  getPersonalityProfile,
  getUserProfile,
  updateUserLanguage,
  upsertUserProfile} from '@/lib/db/profile-actions'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'

interface ProfileClientProps {
  userId: string | null
}

const DIAGNOSES = [
  'Depression',
  'Generalized Anxiety Disorder (GAD)',
  'Panic Disorder / Agoraphobia',
  'ADHD / ADD',
  'Bipolar Disorder',
  'OCD (Obsessive-Compulsive)',
  'PTSD / Trauma',
  'Personality Disorder',
  'Other Condition'
]
const RELATIONSHIPS = ['Single', 'In a Relationship', 'Married', 'Divorced', 'Widowed']
const SLEEP_HABITS = [
  'Sleep well / Rested',
  'Insomnia / Trouble falling asleep',
  'Interrupted sleep / Frequent Waking',
  'Nightmares / Dream terrors',
  'Hypersomnia / Sleeping too much'
]
const DIET_PREFS = ['Omnivore', 'Vegetarian', 'Vegan', 'Keto / Low-Carb', 'Gluten-Free', 'Halal']
const STRESSORS = [
  'Work & Career pressure',
  'Family & Relationship issues',
  'Financial Strain',
  'Health & Chronic Illness',
  'Studies & Academic load',
  'General Future Uncertainty'
]

const translateOption = (val: string, lang: string) => {
  if (lang !== 'ar') return val
  const map: Record<string, string> = {
    'Under 18': 'تحت 18 سنة',
    '18-24': '18-24 سنة',
    '25-34': '25-34 سنة',
    '35-44': '35-44 سنة',
    '45-54': '45-54 سنة',
    '55+': '+55 سنة',
    'Female': 'أنثى',
    'Male': 'ذكر',
    'Other': 'غير ذلك',
    'Prefer not to say': 'أفضل عدم الإفصاح',
    'Depression': 'الاكتئاب',
    'Generalized Anxiety Disorder (GAD)': 'اضطراب القلق العام (GAD)',
    'Panic Disorder / Agoraphobia': 'اضطراب الهلع / الرهاب',
    'ADHD / ADD': 'فرط الحركة وتشتت الانتباه (ADHD)',
    'Bipolar Disorder': 'اضطراب ثنائي القطب',
    'OCD (Obsessive-Compulsive)': 'الوسواس القهري (OCD)',
    'PTSD / Trauma': 'اضطراب ما بعد الصدمة (PTSD)',
    'Personality Disorder': 'اضطرابات الشخصية',
    'Other Condition': 'حالة تشخيصية أخرى',
    'Single': 'أعزب / عزباء',
    'In a Relationship': 'في علاقة عاطفية',
    'Married': 'متزوج / متزوجة',
    'Divorced': 'مطلق / مطلقة',
    'Widowed': 'أرمل / أرملة',
    'Sleep well / Rested': 'أنام جيداً وأشعر بالراحة',
    'Insomnia / Trouble falling asleep': 'الأرق وصعوبة الدخول في النوم',
    'Interrupted sleep / Frequent Waking': 'نوم متقطع واستيقاظ متكرر',
    'Nightmares / Dream terrors': 'كوابيس وأحلام مزعجة مستمرة',
    'Hypersomnia / Sleeping too much': 'خمول ونوم مفرط وزائد',
    'Omnivore': 'غذائي متنوع شامل',
    'Vegetarian': 'نباتي (لا لحوم)',
    'Vegan': 'نباتي صرف (نباتي بالكامل)',
    'Keto / Low-Carb': 'حمية الكيتو / قليل النشويات',
    'Gluten-Free': 'خالي من الغلوتين',
    'Halal': 'أكل حلال وصحي',
    'Work & Career pressure': 'ضغوطات العمل والمسار المهني',
    'Family & Relationship issues': 'العلاقات الأسرية والشركاء',
    'Financial Strain': 'الالتزامات المادية والضغوط المالية',
    'Health & Chronic Illness': 'المخاوف الصحية والأمراض المزمنة',
    'Studies & Academic load': 'الدراسة والضغط الأكاديمي',
    'General Future Uncertainty': 'التفكير المفرط في الغد والمستقبل'
  }
  return map[val] || val
}

export function ProfileClient({ userId }: ProfileClientProps) {
  const { t, isRTL, language, setLanguage } = useLanguage()
  const isAr = language === 'ar'
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const scrollToTop = () => {
    containerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const scrollToBottom = () => {
    if (containerRef.current) {
      containerRef.current.scrollTo({
        top: containerRef.current.scrollHeight,
        behavior: 'smooth'
      })
    }
  }
  
  const [user, setUser] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isUploading, setIsUploading] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [theme, setTheme] = useState<string>('system')
  const [notifications, setNotifications] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  
  // Tab control state
  const [activeTab, setActiveTab] = useState<'account' | 'intake' | 'personality' | 'vault'>('account')

  // Profile data & Lifestyle States
  const [userProfile, setUserProfile] = useState<any>(null)
  const [personalityProfile, setPersonalityProfile] = useState<any>(null)
  const [medicalReportsList, setMedicalReportsList] = useState<any[]>([])

  // Intake preferences states
  const [hasPreviousDiagnosis, setHasPreviousDiagnosis] = useState('')
  const [selectedDiagnoses, setSelectedDiagnoses] = useState<string[]>([])
  const [currentTherapy, setCurrentTherapy] = useState(false)
  const [relationshipStatus, setRelationshipStatus] = useState('')
  const [sleepHabits, setSleepHabits] = useState('')
  const [dietaryPreferences, setDietaryPreferences] = useState('')
  const [selectedStressors, setSelectedStressors] = useState<string[]>([])
  const [isSavingIntake, setIsSavingIntake] = useState(false)

  // Drag and drop uploading state
  const [dragActive, setDragActive] = useState(false)
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false)
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploadTitle, setUploadTitle] = useState('')
  const [uploadReportType, setUploadReportType] = useState('Laboratory Report')
  const [uploadNotes, setUploadNotes] = useState('')
  const [isUploadingReport, setIsUploadingReport] = useState(false)

  // Explanation state
  const [explanationDialogOpen, setExplanationDialogOpen] = useState(false)
  const [selectedReportForExplanation, setSelectedReportForExplanation] = useState<any>(null)
  const [explanationText, setExplanationText] = useState('')
  const [isExplainingJargon, setIsExplainingJargon] = useState(false)

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'system'
    setTimeout(() => {
      setTheme(savedTheme)
    }, 0)
    
    const fetchUserAndProfile = async () => {
      const supabase = createClient()
      const { data: { user: currentUser } } = await supabase.auth.getUser()
      if (currentUser) {
        setUser(currentUser)
        setEmail(currentUser.email || '')
        setName(currentUser.user_metadata?.full_name || currentUser.user_metadata?.name || currentUser.email?.split('@')[0] || '')
        const rawAvatar = currentUser.user_metadata?.avatar_url || currentUser.user_metadata?.picture
        let cleanAvatar = rawAvatar
        if (cleanAvatar && cleanAvatar.startsWith('http://supabase-kong:8000')) {
          cleanAvatar = cleanAvatar.replace('http://supabase-kong:8000', 'http://localhost:8000')
        }
        setAvatarUrl(cleanAvatar)

        if (userId) {
          try {
            const profile = await getUserProfile(userId)
            if (profile) {
              setUserProfile(profile)
              if (profile.language && profile.language !== language) {
                setLanguage(profile.language as any)
              }
              setHasPreviousDiagnosis(profile.hasPreviousDiagnosis || 'No')
              setSelectedDiagnoses(profile.previousDiagnoses || [])
              setCurrentTherapy(profile.currentTherapy || false)
              setRelationshipStatus(profile.relationshipStatus || 'Single')
              setSleepHabits(profile.sleepHabits || 'Sleep well / Rested')
              setDietaryPreferences(profile.dietaryPreferences || 'Omnivore')
              setSelectedStressors(profile.primaryStressors || [])
            }

            const personality = await getPersonalityProfile(userId)
            if (personality) {
              setPersonalityProfile(personality)
            }

            const reports = await getMedicalReports(userId)
            if (reports) {
              setMedicalReportsList(reports)
            }
          } catch (err) {
            console.error('Error fetching vault data:', err)
          }
        }
      }
      setIsLoading(false)
    }
    fetchUserAndProfile()
  }, [userId, language, setLanguage])

  const handleAvatarClick = () => {
    fileInputRef.current?.click()
  }

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !user) return

    if (file.size > 5 * 1024 * 1024) {
      toast.error(isAr ? 'حجم الملف كبير جداً (الأقصى 5 ميجابايت)' : 'File too large (max 5MB)')
      return
    }

    setIsUploading(true)
    const toastId = toast.loading(isAr ? 'جاري رفع الصورة...' : 'Uploading avatar...')

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('chatId', 'avatars')

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      })

      if (!res.ok) throw new Error('Upload failed')

      const { file: uploaded } = await res.json()
      const publicUrl = uploaded.url

      const supabase = createClient()
      const { error: authError } = await supabase.auth.updateUser({
        data: { avatar_url: publicUrl }
      })

      if (authError) throw authError

      let resolvedUrl = publicUrl
      if (resolvedUrl && resolvedUrl.startsWith('http://supabase-kong:8000')) {
        resolvedUrl = resolvedUrl.replace('http://supabase-kong:8000', 'http://localhost:8000')
      }

      setAvatarUrl(resolvedUrl)
      toast.success(isAr ? 'تم تحديث الصورة!' : 'Avatar updated!', { id: toastId })
      router.refresh()
    } catch (err) {
      console.error(err)
      toast.error(isAr ? 'فشل التحديث' : 'Failed to update', { id: toastId })
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleThemeChange = (newTheme: string) => {
    setTheme(newTheme)
    localStorage.setItem('theme', newTheme)
    document.documentElement.classList.remove('light', 'dark')
    if (newTheme === 'system') {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
      document.documentElement.classList.add(systemTheme)
    } else {
      document.documentElement.classList.add(newTheme)
    }
  }

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  const handleSaveAccount = async () => {
    if (!user) return
    setIsSaving(true)
    const toastId = toast.loading(isAr ? 'جاري حفظ التغييرات...' : 'Saving changes...')
    try {
      const supabase = createClient()
      const { error: authError } = await supabase.auth.updateUser({
        data: { full_name: name, name: name }
      })
      if (authError) throw authError
      toast.success(isAr ? 'تم حفظ التغييرات بنجاح!' : 'Changes saved successfully!', { id: toastId })
      router.refresh()
    } catch (err) {
      console.error(err)
      toast.error(isAr ? 'فشل حفظ التغييرات' : 'Failed to save changes', { id: toastId })
    } finally {
      setIsSaving(false)
    }
  }

  const handleSaveIntake = async () => {
    if (!userId) return
    setIsSavingIntake(true)
    const toastId = toast.loading(isAr ? 'جاري حفظ تفضيلاتك وسجلك الطبي...' : 'Saving intake and clinical profile...')
    try {
      await upsertUserProfile({
        userId,
        ageGroup: userProfile?.ageGroup || '25-34',
        gender: userProfile?.gender || 'Prefer not to say',
        country: userProfile?.country || 'Egypt',
        city: userProfile?.city || 'Cairo',
        demographicGroup: userProfile?.demographicGroup || 'Egyptian',
        onboarded: true,
        interests: userProfile?.interests || [],
        focusAreas: userProfile?.focusAreas || [],
        hobbies: userProfile?.hobbies || [],
        locationPermission: userProfile?.locationPermission || false,
        latitude: userProfile?.latitude || null,
        longitude: userProfile?.longitude || null,
        
        hasPreviousDiagnosis,
        previousDiagnoses: selectedDiagnoses,
        currentTherapy,
        relationshipStatus,
        primaryStressors: selectedStressors,
        sleepHabits,
        dietaryPreferences
      })
      toast.success(isAr ? 'تم تحديث سجلك الطبي وتفضيلاتك بنجاح!' : 'Intake profile and clinical history updated successfully!', { id: toastId })
      router.refresh()
    } catch (err) {
      console.error(err)
      toast.error(isAr ? 'فشل حفظ التفضيلات' : 'Failed to update preferences', { id: toastId })
    } finally {
      setIsSavingIntake(false)
    }
  }

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0]
      if (file.size > 5 * 1024 * 1024) {
        toast.error(isAr ? 'حجم الملف كبير جداً (الأقصى 5 ميجابايت)' : 'File too large (max 5MB)')
        return
      }
      const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
      if (!allowed.includes(file.type)) {
        toast.error(isAr ? 'نوع الملف غير مدعوم (فقط الصور وملفات PDF)' : 'Unsupported file type (images & PDFs only)')
        return
      }
      setUploadFile(file)
      setUploadTitle(file.name.replace(/\.[^/.]+$/, ""))
      setUploadDialogOpen(true)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      setUploadFile(file)
      setUploadTitle(file.name.replace(/\.[^/.]+$/, ""))
      setUploadDialogOpen(true)
    }
  }

  const handleUploadReport = async () => {
    if (!uploadFile || !userId) return
    setIsUploadingReport(true)
    const toastId = toast.loading(isAr ? 'جاري رفع الملف وحفظ المستند...' : 'Uploading file and saving document...')
    try {
      const formData = new FormData()
      formData.append('file', uploadFile)
      formData.append('chatId', 'medical-vault')

      const uploadRes = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      })

      if (!uploadRes.ok) throw new Error('File upload to storage failed')

      const uploadData = await uploadRes.json()
      const { file: uploaded } = uploadData

      const saveRes = await fetch('/api/medical-reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: uploadTitle,
          reportType: uploadReportType,
          fileUrl: uploaded.url,
          fileType: uploaded.mediaType,
          notes: uploadNotes
        })
      })

      if (!saveRes.ok) throw new Error('Saving report metadata failed')

      const savedReport = await saveRes.json()
      setMedicalReportsList(prev => [savedReport, ...prev])
      toast.success(isAr ? 'تم الرفع بنجاح وحفظ التقرير الخزني!' : 'Document successfully saved to Medical Vault!', { id: toastId })
      setUploadDialogOpen(false)
      setUploadFile(null)
      setUploadTitle('')
      setUploadNotes('')
    } catch (error: any) {
      console.error(error)
      toast.error(isAr ? 'فشل رفع وحفظ المستند الطبي' : 'Failed to save document to Medical Vault', { id: toastId })
    } finally {
      setIsUploadingReport(false)
    }
  }

  const handleExplainJargon = async (report: any) => {
    setSelectedReportForExplanation(report)
    setExplanationText(report.analysisResult || '')
    setExplanationDialogOpen(true)

    if (report.analysisResult) return

    setIsExplainingJargon(true)
    try {
      const res = await fetch('/api/medical-reports/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportId: report.id })
      })

      if (!res.ok) throw new Error('AI analysis failed')

      const data = await res.json()
      setExplanationText(data.analysisResult)
      setMedicalReportsList(prev =>
        prev.map(r => r.id === report.id ? { ...r, analysisResult: data.analysisResult } : r)
      )
    } catch (err) {
      console.error(err)
      toast.error(isAr ? 'فشل تحليل التقرير الطبي بالذكاء الاصطناعي' : 'Failed to perform AI analysis on report')
    } finally {
      setIsExplainingJargon(false)
    }
  }

  const handleDeleteReport = async (reportId: string) => {
    const confirmed = window.confirm(
      isAr
        ? 'هل أنت متأكد من حذف هذا المستند من الخزانة الطبية؟'
        : 'Are you sure you want to delete this document from the Medical Vault?'
    )
    if (!confirmed) return

    const toastId = toast.loading(isAr ? 'جاري حذف المستند...' : 'Deleting document...')
    try {
      const res = await fetch(`/api/medical-reports?id=${reportId}`, {
        method: 'DELETE'
      })

      if (!res.ok) throw new Error('Deletion failed')

      setMedicalReportsList(prev => prev.filter(r => r.id !== reportId))
      toast.success(isAr ? 'تم حذف المستند بنجاح!' : 'Document deleted successfully!', { id: toastId })
    } catch (error) {
      console.error(error)
      toast.error(isAr ? 'فشل حذف المستند' : 'Failed to delete document', { id: toastId })
    }
  }

  const handleExportData = async () => {
    const toastId = toast.loading(isAr ? 'جاري تحضير وتصدير بياناتك...' : 'Preparing and exporting your data...')
    try {
      const res = await fetch('/api/profile/export', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })
      if (!res.ok) throw new Error('Export failed')
      
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `mindcare_profile_export_${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      
      toast.success(isAr ? 'تم تصدير البيانات بنجاح!' : 'Data exported successfully!', { id: toastId })
    } catch (err) {
      console.error(err)
      toast.error(isAr ? 'فشل تصدير البيانات' : 'Failed to export data', { id: toastId })
    }
  }

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      isAr 
        ? 'هل أنت متأكد؟ سيتم حذف حسابك وكل بياناتك نهائياً من النظام.' 
        : 'Are you sure? This will permanently wipe your account and all associated data from the system.'
    )
    if (!confirmed) return

    const toastId = toast.loading(isAr ? 'جاري حذف الحساب...' : 'Deleting account...')
    try {
      const res = await fetch('/api/profile/delete', {
        method: 'DELETE'
      })
      if (!res.ok) throw new Error('Deletion failed')

      const supabase = createClient()
      await supabase.auth.signOut()
      
      toast.success(isAr ? 'تم حذف الحساب بنجاح.' : 'Account deleted successfully.', { id: toastId })
      router.push('/')
      router.refresh()
    } catch (err) {
      console.error(err)
      toast.error(isAr ? 'فشل حذف الحساب' : 'Failed to delete account', { id: toastId })
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-muted-foreground">{t('loading')}</div>
      </div>
    )
  }

  const getInitials = (n: string, e: string | undefined) => {
    if (n && n !== 'User') {
      const names = n.split(' ')
      if (names.length > 1) return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase()
      return n.substring(0, 2).toUpperCase()
    }
    if (e) return e.split('@')[0].substring(0, 2).toUpperCase()
    return 'U'
  }

  const handleDiagnosisToggle = (diag: string) => {
    setSelectedDiagnoses(prev =>
      prev.includes(diag) ? prev.filter(d => d !== diag) : [...prev, diag]
    )
  }

  const handleStressorToggle = (stres: string) => {
    setSelectedStressors(prev =>
      prev.includes(stres) ? prev.filter(s => s !== stres) : [...prev, stres]
    )
  }

  return (
    <div ref={containerRef} className="w-full h-full overflow-y-auto px-4 py-8 md:px-8 relative scrollbar-thin">
      <div className={cn("flex flex-col gap-6 max-w-4xl mx-auto pb-24", isRTL && "text-right")} dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-neutral-100">{t('profile')}</h1>
          <p className="text-muted-foreground mt-1">
            {isAr ? 'خزانة تفضيلاتك، ملفك الطبي وسجلك المعرفي الذاتي' : 'Your preferences vault, clinical history and self-insights'}
          </p>
        </div>
        <Button variant="outline" onClick={handleLogout} className={cn("gap-2 border-neutral-800 text-neutral-400 hover:text-neutral-200", isRTL && "flex-row-reverse")}>
          <LogOut className="size-4" />
          {t('logout')}
        </Button>
      </div>

      {/* Profile Info Banner */}
      <Card className="overflow-hidden border border-neutral-900 bg-neutral-950/40 backdrop-blur-md">
        <div className="h-28 bg-gradient-to-r from-emerald-950/40 to-teal-900/20 border-b border-neutral-900" />
        <CardContent className="pt-0 pb-6">
          <div className="flex flex-col sm:flex-row items-center gap-4 -mt-12">
            <div className="relative group">
              <Avatar className="size-24 border-4 border-neutral-950 shadow-xl bg-neutral-900">
                <AvatarImage src={avatarUrl || undefined} alt={name} />
                <AvatarFallback className="text-2xl font-bold bg-emerald-950/40 text-emerald-400 border border-emerald-500/20">{getInitials(name, email)}</AvatarFallback>
              </Avatar>
              <button
                onClick={handleAvatarClick}
                disabled={isUploading}
                className="absolute bottom-0 right-0 size-8 rounded-full bg-emerald-500 text-neutral-950 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md hover:scale-105 disabled:opacity-50"
              >
                {isUploading ? (
                  <Loader2 className="size-4 animate-spin text-neutral-950" />
                ) : (
                  <Camera className="size-4 text-neutral-950" />
                )}
              </button>
            </div>
            <div className="flex-1 text-center sm:text-left">
              <h2 className="text-xl font-bold text-neutral-100 mt-2">{name || email}</h2>
              <p className="text-sm text-neutral-400 flex items-center justify-center sm:justify-start gap-2 mt-1">
                <Mail className="size-3.5 text-emerald-500" />
                {email}
              </p>
            </div>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleAvatarChange}
            className="hidden"
            aria-label="Upload Avatar"
          />
        </CardContent>
      </Card>

      {/* Brutalist High-Contrast Premium Tab Selector */}
      <div className="flex flex-wrap gap-2 border-b border-neutral-900 pb-2">
        {[
          { id: 'account', name: isAr ? 'الحساب والتفضيلات' : 'Account & Prefs', icon: User },
          { id: 'intake', name: isAr ? 'السجل الطبي ونمط الحياة' : 'Intake & Lifestyle', icon: ClipboardList },
          { id: 'personality', name: isAr ? 'خارطة الوعي الذاتي (AI)' : 'AI Mind Snapshot', icon: Brain },
          { id: 'vault', name: isAr ? 'الخزانة والمستندات الطبية' : 'Medical Vault', icon: FileText }
        ].map(tab => {
          const ActiveIcon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold transition-all border",
                isActive
                  ? "bg-emerald-950/30 text-emerald-400 border-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.15)]"
                  : "border-neutral-900 bg-neutral-950/20 text-neutral-400 hover:text-neutral-200 hover:border-neutral-800"
              )}
            >
              <ActiveIcon className="size-4 shrink-0" />
              {tab.name}
            </button>
          )
        })}
      </div>

      {/* Tab Contents */}
      <div className="space-y-6">
        {/* TAB 1: ACCOUNT & PREFERENCES */}
        {activeTab === 'account' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* Basic Info */}
            <Card className="border border-neutral-900 bg-neutral-950/40 backdrop-blur-md">
              <CardHeader>
                <CardTitle className={cn("flex items-center gap-2 text-neutral-100", isRTL && "flex-row-reverse")}>
                  <User className="size-5 text-emerald-500" />
                  {t('account')}
                </CardTitle>
                <CardDescription className={cn(isRTL && "text-right")}>
                  {isAr ? 'معلومات حسابك الأساسية والاسم المعروض' : 'Your basic account information and display name'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-2">
                  <Label className={cn(isRTL && "text-right")}>{t('fullName')}</Label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={cn("bg-neutral-900/60 border-neutral-800 text-neutral-100 focus:border-emerald-500", isRTL && "text-right")}
                    placeholder={isAr ? 'الاسم الكامل' : 'Full Name'}
                  />
                </div>
                <div className="grid gap-2">
                  <Label className={cn(isRTL && "text-right")}>{t('emailLabel')}</Label>
                  <Input value={email} disabled className={cn("bg-neutral-950 border-neutral-900 text-neutral-500 cursor-not-allowed", isRTL && "text-right")} />
                  <p className="text-[10px] text-neutral-500 mt-0.5">
                    {isAr ? 'لتغيير البريد الإلكتروني أو التوثيق، تواصل مع فريق المطورين' : 'To change email, contact developer support'}
                  </p>
                </div>
                <div className={cn("flex pt-2", isRTL ? "justify-start" : "justify-end")}>
                  <Button
                    onClick={handleSaveAccount}
                    disabled={isSaving || !name.trim()}
                    className="min-w-[120px] bg-emerald-500 hover:bg-emerald-600 text-neutral-950 font-bold rounded-lg"
                  >
                    {isSaving ? (
                      <Loader2 className="size-4 animate-spin text-neutral-950" />
                    ) : (
                      isAr ? 'حفظ التغييرات' : 'Save Changes'
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Display & Language */}
            <Card className="border border-neutral-900 bg-neutral-950/40 backdrop-blur-md">
              <CardHeader>
                <CardTitle className={cn("flex items-center gap-2 text-neutral-100", isRTL && "flex-row-reverse")}>
                  <Globe className="size-5 text-emerald-500" />
                  {t('preferences')}
                </CardTitle>
                <CardDescription className={cn(isRTL && "text-right")}>
                  {isAr ? 'تخصيص واجهة التطبيق واللغة والمظهر' : 'Customize app language, interface layout and visual theme'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Globe className="size-5 text-neutral-400" />
                    <div>
                      <p className="font-bold text-neutral-200 text-sm">{isAr ? 'لغة النظام' : 'System Language'}</p>
                      <p className="text-xs text-neutral-400">{isAr ? 'اختر لغة العرض والتوجيه الإيجابي' : 'Select preferred display language'}</p>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <Button
                      variant={language === 'en' ? 'default' : 'outline'}
                      size="sm"
                      onClick={async () => {
                        setLanguage('en')
                        if (userId) {
                          try {
                            await updateUserLanguage(userId, 'en')
                          } catch (err) {
                            console.error('Failed to save language choice:', err)
                          }
                        }
                      }}
                      className={cn("text-xs font-semibold px-3 h-8", language === 'en' ? 'bg-emerald-500 text-neutral-950 hover:bg-emerald-600' : 'border-neutral-800 text-neutral-400 hover:text-neutral-200')}
                    >
                      English
                    </Button>
                    <Button
                      variant={language === 'ar' ? 'default' : 'outline'}
                      size="sm"
                      onClick={async () => {
                        setLanguage('ar')
                        if (userId) {
                          try {
                            await updateUserLanguage(userId, 'ar')
                          } catch (err) {
                            console.error('Failed to save language choice:', err)
                          }
                        }
                      }}
                      className={cn("text-xs font-semibold px-3 h-8", language === 'ar' ? 'bg-emerald-500 text-neutral-950 hover:bg-emerald-600' : 'border-neutral-800 text-neutral-400 hover:text-neutral-200')}
                    >
                      العربية
                    </Button>
                  </div>
                </div>

                <Separator className="bg-neutral-900" />

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Palette className="size-5 text-neutral-400" />
                    <div>
                      <p className="font-bold text-neutral-200 text-sm">{isAr ? 'مظهر النظام' : 'Visual Theme'}</p>
                      <p className="text-xs text-neutral-400">{isAr ? 'مظهر التطبيق المفضل لك' : 'Your preferred application palette theme'}</p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    {['light', 'dark', 'system'].map(tOption => (
                      <Button
                        key={tOption}
                        variant={theme === tOption ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => handleThemeChange(tOption)}
                        className={cn(
                          "text-xs font-semibold px-2.5 h-8 gap-1",
                          theme === tOption
                            ? 'bg-emerald-500 text-neutral-950 hover:bg-emerald-600'
                            : 'border-neutral-800 text-neutral-400 hover:text-neutral-200'
                        )}
                      >
                        {tOption === 'light' && <Sun className="size-3" />}
                        {tOption === 'dark' && <Moon className="size-3" />}
                        {tOption === 'light' ? (isAr ? 'فاتح' : 'Light') : tOption === 'dark' ? (isAr ? 'داكن' : 'Dark') : (isAr ? 'النظام' : 'System')}
                      </Button>
                    ))}
                  </div>
                </div>

                <Separator className="bg-neutral-900" />

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Bell className="size-5 text-neutral-400" />
                    <div>
                      <p className="font-bold text-neutral-200 text-sm">{isAr ? 'الإشعارات الصوتية والمنبثقة' : 'App Alerts & Notifications'}</p>
                      <p className="text-xs text-neutral-400">{isAr ? 'تفعيل تنبيهات التحليل وجلسات النوم' : 'Enable mental trends, tips & chat reminders'}</p>
                    </div>
                  </div>
                  <Switch
                    checked={notifications}
                    onCheckedChange={setNotifications}
                    className="data-[state=checked]:bg-emerald-500"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Security Passwords */}
            <Card className="border border-neutral-900 bg-neutral-950/40 backdrop-blur-md">
              <CardHeader>
                <CardTitle className={cn("flex items-center gap-2 text-neutral-100", isRTL && "flex-row-reverse")}>
                  <Shield className="size-5 text-emerald-500" />
                  {t('security')}
                </CardTitle>
                <CardDescription className={cn(isRTL && "text-right")}>
                  {isAr ? 'أمان حسابك وسرية بياناتك المشفرة' : 'Update credentials and vault protection logs'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-neutral-200 text-sm">{isAr ? 'تحديث كلمة المرور' : 'Update Password'}</p>
                    <p className="text-xs text-neutral-400">{isAr ? 'تغيير كلمة المرور الخاصة بحسابك بأمان' : 'Change password of your secure account'}</p>
                  </div>
                  <Button variant="outline" asChild className="border-neutral-800 text-neutral-400 hover:text-neutral-200 h-9 rounded-lg">
                    <a href="/auth/update-password">
                      {isAr ? 'تحديث الآن' : 'Update Password'}
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Exporters and Wipers */}
            <Card className="border border-neutral-900 bg-neutral-950/40 backdrop-blur-md">
              <CardHeader>
                <CardTitle className={cn("flex items-center gap-2 text-neutral-100", isRTL && "flex-row-reverse")}>
                  <Download className="size-5 text-emerald-500" />
                  {isAr ? 'البيانات والخصوصية الإكلينيكية' : 'Clinical Privacy & Data Exports'}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-neutral-200 text-sm">{isAr ? 'تصدير سجلك الطبي والملف التوجيهي' : 'Export Full Psychological Portfolio'}</p>
                    <p className="text-xs text-neutral-400">{isAr ? 'تحميل نسخة مشفرة بصيغة JSON لجميع بياناتك الطبية والشخصية' : 'Download a complete JSON portfolio of chats, vault and logs'}</p>
                  </div>
                  <Button variant="outline" onClick={handleExportData} className={cn("gap-2 border-neutral-800 text-neutral-400 hover:text-neutral-200 h-9 rounded-lg", isRTL && "flex-row-reverse")}>
                    <Download className="size-4" />
                    {isAr ? 'تصدير Portfolio' : 'Export'}
                  </Button>
                </div>
                <Separator className="bg-neutral-900" />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-red-500 text-sm">{isAr ? 'حذف الحساب نهائياً' : 'Permanently Delete Account'}</p>
                    <p className="text-xs text-neutral-400">{isAr ? 'مسح فوري وشامل لجميع سجلاتك الطبية والشخصية ومستندات الخزانة نهائياً' : 'Wipes all chats, medical scan uploads, and clinical intake permanently'}</p>
                  </div>
                  <Button variant="outline" onClick={handleDeleteAccount} className={cn("gap-2 border-red-500/20 text-red-500 hover:text-red-400 hover:bg-red-950/20 h-9 rounded-lg", isRTL && "flex-row-reverse")}>
                    <Trash2 className="size-4" />
                    {isAr ? 'حذف الحساب' : 'Delete Account'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAB 2: MY INTAKE & LIFESTYLE VAULT */}
        {activeTab === 'intake' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <Card className="border border-neutral-900 bg-neutral-950/40 backdrop-blur-md">
              <CardHeader className="border-b border-neutral-900">
                <CardTitle className="flex items-center gap-2 text-neutral-100">
                  <ClipboardList className="size-5 text-emerald-500" />
                  {isAr ? 'الملف الطبي والتوجيهي المطور' : 'Lifestyle Intake & Clinical Vault'}
                </CardTitle>
                <CardDescription>
                  {isAr ? 'تساعد هذه البيانات الإكلينيكية واليومية في صياغة توجيه ودعم إيجابي عالي الفعالية والدقة بالذكاء الاصطناعي.' : 'Update clinical and everyday parameters to align positive AI coaching roadmap.'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6 pt-6">
                {/* Clinical Diagnosis history */}
                <div className="space-y-3">
                  <Label className="text-sm font-bold text-neutral-200 flex items-center gap-2">
                    <HeartPulse className="size-4 text-emerald-500" />
                    {isAr ? 'هل تم تشخيصك سابقاً بأي حالة نفسية أو إكلينيكية من قبل طبيب مختص؟' : 'Have you ever been professionally diagnosed with a mental health condition?'}
                  </Label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: 'No', name: isAr ? 'لا، لم أُشخص' : 'No, never' },
                      { id: 'Yes', name: isAr ? 'نعم، تم تشخيصي' : 'Yes, diagnosed' },
                      { id: 'Unsure', name: isAr ? 'غير متأكد حالياً' : 'Unsure' },
                      { id: 'Secret', name: isAr ? 'أفضل عدم الإفصاح' : 'Prefer not to say' }
                    ].map(item => {
                      const active = hasPreviousDiagnosis === item.id
                      return (
                        <Button
                          key={item.id}
                          variant="outline"
                          type="button"
                          className={cn(
                            "text-xs h-10 transition-all rounded-lg",
                            active
                              ? 'bg-emerald-950/30 text-emerald-400 border-emerald-500'
                              : 'border-neutral-800 bg-neutral-900/40 text-neutral-400 hover:text-neutral-200'
                          )}
                          onClick={() => {
                            setHasPreviousDiagnosis(item.id)
                            if (item.id !== 'Yes') setSelectedDiagnoses([])
                          }}
                        >
                          {item.name}
                        </Button>
                      )
                    })}
                  </div>
                </div>

                {hasPreviousDiagnosis === 'Yes' && (
                  <div className="space-y-3 p-4 border border-neutral-900 bg-neutral-950/60 rounded-xl animate-in fade-in duration-300">
                    <Label className="text-xs font-bold text-neutral-400">
                      {isAr ? 'اختر التشخيصات السابقة التي تنطبق عليك:' : 'Select diagnostic histories:'}
                    </Label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {DIAGNOSES.map(diag => {
                        const active = selectedDiagnoses.includes(diag)
                        return (
                          <div
                            key={diag}
                            onClick={() => handleDiagnosisToggle(diag)}
                            className={cn(
                              "flex items-center justify-between p-2.5 rounded-lg border cursor-pointer transition-all text-xs font-semibold",
                              active
                                ? 'bg-emerald-950/20 border-emerald-500 text-emerald-300'
                                : 'border-neutral-800 bg-neutral-900/20 text-neutral-400 hover:border-neutral-700'
                            )}
                          >
                            <span>{translateOption(diag, language)}</span>
                            <div className={cn("size-4 rounded-md border flex items-center justify-center shrink-0", active ? "bg-emerald-500 border-emerald-500 text-neutral-950" : "border-neutral-700")}>
                              {active && <Check className="size-2.5 stroke-[3px]" />}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* current therapy toggle */}
                <div className="flex items-center justify-between p-4 rounded-xl border border-neutral-900 bg-neutral-900/20">
                  <div>
                    <Label className="text-xs font-bold text-neutral-200 block">{isAr ? 'هل تخضع لجلسات علاج نفسي أو استشارات نشطة حالياً؟' : 'Are you currently undergoing active psychotherapy or counseling?'}</Label>
                    <span className="text-[10px] text-neutral-500 block mt-0.5">{isAr ? 'يساعد هذا في تكامل التوجيه الذاتي للتطبيق مع مسارك العلاجي الخارجي.' : 'Helps positive coaching routines mesh with clinical providers.'}</span>
                  </div>
                  <Switch
                    checked={currentTherapy}
                    onCheckedChange={setCurrentTherapy}
                    className="data-[state=checked]:bg-emerald-500"
                  />
                </div>

                <Separator className="bg-neutral-900" />

                {/* Relationship Status */}
                <div className="space-y-3">
                  <Label className="text-sm font-bold text-neutral-200 flex items-center gap-2">
                    <User className="size-4 text-emerald-500" />
                    {isAr ? 'ما هي حالتك الاجتماعية الحالية؟' : 'What is your current relationship status?'}
                  </Label>
                  <div className="flex flex-wrap gap-2">
                    {RELATIONSHIPS.map(rel => {
                      const active = relationshipStatus === rel
                      return (
                        <Button
                          key={rel}
                          variant="outline"
                          type="button"
                          className={cn(
                            "text-xs h-10 px-4 rounded-lg",
                            active
                              ? 'bg-emerald-950/30 text-emerald-400 border-emerald-500'
                              : 'border-neutral-800 bg-neutral-900/40 text-neutral-400 hover:text-neutral-200'
                          )}
                          onClick={() => setRelationshipStatus(rel)}
                        >
                          {translateOption(rel, language)}
                        </Button>
                      )
                    })}
                  </div>
                </div>

                {/* Sleep Habits */}
                <div className="space-y-3">
                  <Label className="text-sm font-bold text-neutral-200 flex items-center gap-2">
                    <Activity className="size-4 text-emerald-500" />
                    {isAr ? 'كيف تقيم جودة ونمط نومك اليومي مؤخراً؟' : 'How would you describe your typical sleep habits lately?'}
                  </Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {SLEEP_HABITS.map(sleep => {
                      const active = sleepHabits === sleep
                      return (
                        <button
                          key={sleep}
                          type="button"
                          onClick={() => setSleepHabits(sleep)}
                          className={cn(
                            "p-3 text-right sm:text-start rounded-lg border text-xs font-semibold transition-all",
                            active
                              ? 'bg-emerald-950/20 border-emerald-500 text-emerald-400'
                              : 'border-neutral-800 bg-neutral-900/30 text-neutral-400 hover:border-neutral-700'
                          )}
                        >
                          {translateOption(sleep, language)}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Diet preference */}
                <div className="space-y-3">
                  <Label className="text-sm font-bold text-neutral-200 flex items-center gap-2">
                    <Zap className="size-4 text-emerald-500" />
                    {isAr ? 'ما هي خياراتك وحميتك الغذائية المتبعة؟' : 'What are your dietary preferences or choices?'}
                  </Label>
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                    {DIET_PREFS.map(diet => {
                      const active = dietaryPreferences === diet
                      return (
                        <Button
                          key={diet}
                          variant="outline"
                          type="button"
                          className={cn(
                            "text-xs h-10 px-1 rounded-lg",
                            active
                              ? 'bg-emerald-950/30 text-emerald-400 border-emerald-500'
                              : 'border-neutral-800 bg-neutral-900/40 text-neutral-400 hover:text-neutral-200'
                          )}
                          onClick={() => setDietaryPreferences(diet)}
                        >
                          {translateOption(diet, language)}
                        </Button>
                      )
                    })}
                  </div>
                </div>

                <Separator className="bg-neutral-900" />

                {/* Primary Stressors */}
                <div className="space-y-3">
                  <Label className="text-sm font-bold text-neutral-200 flex items-center gap-2">
                    <AlertTriangle className="size-4 text-emerald-500" />
                    {isAr ? 'ما هي مصادر القلق والضغوطات الأساسية التي تواجهها حالياً؟' : 'What are your primary stressors or pressures right now?'}
                  </Label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {STRESSORS.map(stres => {
                      const active = selectedStressors.includes(stres)
                      return (
                        <div
                          key={stres}
                          onClick={() => handleStressorToggle(stres)}
                          className={cn(
                            "flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all text-xs font-semibold",
                            active
                              ? 'bg-emerald-950/20 border-emerald-500 text-emerald-300'
                              : 'border-neutral-800 bg-neutral-900/20 text-neutral-400 hover:border-neutral-700'
                          )}
                        >
                          <span>{translateOption(stres, language)}</span>
                          <div className={cn("size-4 rounded-md border flex items-center justify-center shrink-0", active ? "bg-emerald-500 border-emerald-500 text-neutral-950" : "border-neutral-700")}>
                            {active && <Check className="size-2.5 stroke-[3px]" />}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div className="flex pt-4 justify-end border-t border-neutral-900">
                  <Button
                    onClick={handleSaveIntake}
                    disabled={isSavingIntake}
                    className="min-w-[150px] bg-emerald-500 hover:bg-emerald-600 text-neutral-950 font-bold rounded-lg h-11"
                  >
                    {isSavingIntake ? (
                      <Loader2 className="size-4 animate-spin text-neutral-950" />
                    ) : (
                      isAr ? 'حفظ البيانات الطبية' : 'Save Intake Profile'
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAB 3: AI PSYCHOLOGY MIND MAP */}
        {activeTab === 'personality' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <Card className="border border-neutral-900 bg-neutral-950/40 backdrop-blur-md overflow-hidden">
              <CardHeader className="border-b border-neutral-900 bg-gradient-to-r from-emerald-950/20 to-transparent">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-neutral-100">
                    <Brain className="size-5 text-emerald-500 animate-pulse" />
                    {isAr ? 'خزانة وعيك الذاتي وملفك التوجيهي (AI)' : 'AI Coaching & Self-Insights Mind Map'}
                  </CardTitle>
                  {personalityProfile?.secretPowers && (
                    <div className="flex items-center gap-1 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full text-[10px] font-bold text-emerald-400">
                      <Sparkles className="size-3" />
                      <span>{personalityProfile.secretPowers}</span>
                    </div>
                  )}
                </div>
                <CardDescription>
                  {isAr ? 'تحليل عميق وتوجيه ذاتي مستمر مبني على تفاعلاتك ومحادثاتك اليومية الإيجابية مع التطبيق.' : 'Dynamically compiled mental snapshots, strengths, and active coaching notes derived from chat sessions.'}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                {personalityProfile ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Strengths card */}
                    <Card className="border border-neutral-900 bg-neutral-900/20 p-5 rounded-xl">
                      <h3 className="text-sm font-bold text-emerald-400 flex items-center gap-2 mb-2">
                        <Check className="size-4 stroke-[3px]" />
                        {isAr ? 'نقاط القوة التوجيهية الحالية' : 'Identified Core Strengths'}
                      </h3>
                      <p className="text-xs text-neutral-300 leading-relaxed font-semibold">
                        {personalityProfile.strengths || (isAr ? 'لم يتم صياغتها بعد.' : 'No strengths compiled yet.')}
                      </p>
                    </Card>

                    {/* Weaknesses card */}
                    <Card className="border border-neutral-900 bg-neutral-900/20 p-5 rounded-xl">
                      <h3 className="text-sm font-bold text-amber-500 flex items-center gap-2 mb-2">
                        <AlertTriangle className="size-4" />
                        {isAr ? 'أهداف التطوير والمسارات المهنية' : 'Growth & Adaptive Focus Areas'}
                      </h3>
                      <p className="text-xs text-neutral-300 leading-relaxed font-semibold">
                        {personalityProfile.weaknesses || (isAr ? 'لم يتم رصدها بعد.' : 'No growth areas identified yet.')}
                      </p>
                    </Card>

                    {/* Secret Power detailed */}
                    <Card className="md:col-span-2 border border-neutral-900 bg-neutral-900/20 p-5 rounded-xl">
                      <h3 className="text-sm font-bold text-teal-400 flex items-center gap-2 mb-2">
                        <Sparkles className="size-4" />
                        {isAr ? 'صيغة القوة الكامنة لديك (Empowerment Formula)' : 'Your Active Secret Power Formula'}
                      </h3>
                      <div className="p-3 bg-teal-950/20 border border-teal-500/15 rounded-lg text-xs font-bold text-teal-300 mb-2">
                        {personalityProfile.secretPowers || 'Resilience Catalyst'}
                      </div>
                      <p className="text-xs text-neutral-400 leading-relaxed">
                        {isAr 
                          ? 'هذا النمط يمثل ميزتك النفسية الفريدة التي تم استخلاصها من محادثاتك وسلوكك التوجيهي، استخدمها لتنشيط طاقتك اليومية.' 
                          : 'This psychological pattern reflects your active resilience profile analyzed dynamically from emotional expressions.'}
                      </p>
                    </Card>

                    {/* Active Coaching notes */}
                    <Card className="md:col-span-2 border border-neutral-900 bg-neutral-900/20 p-5 rounded-xl">
                      <h3 className="text-sm font-bold text-neutral-200 flex items-center gap-2 mb-2">
                        <ClipboardList className="size-4 text-emerald-500" />
                        {isAr ? 'ملاحظات وتوجيهات المساعد الشخصي' : 'Active Coach Mental Sandbox'}
                      </h3>
                      <p className="text-xs text-neutral-400 leading-relaxed whitespace-pre-line font-medium">
                        {personalityProfile.notes || (isAr ? 'لا توجد ملاحظات توجيهية نشطة حالياً.' : 'Your coaching vault is clean. Initiate chat sessions to compile AI insights.')}
                      </p>
                    </Card>
                  </div>
                ) : (
                  <div className="text-center py-12 px-4 space-y-4">
                    <div className="mx-auto flex size-14 items-center justify-center rounded-full border border-neutral-800 bg-neutral-900/40">
                      <Brain className="size-7 text-neutral-500" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-neutral-300">{isAr ? 'خزانة الوعي والملف الشخصي قيد التطوير' : 'Coaching Sandbox Is Calibrating'}</h3>
                      <p className="text-xs text-neutral-400 max-w-sm mx-auto leading-relaxed">
                        {isAr 
                          ? 'بمجرد أن تبدأ محادثاتك الإيجابية اليومية مع المساعد الذكي، سيقوم محرك التوجيه برصد وتحليل نقاط قوتك، أهدافك الحياتية وسلوكك التوجيهي التكيفي وعرضه هنا تلقائياً.' 
                          : 'As you interact with our AI assistant, positive psychological patterns, secret powers and growth roadmaps will appear dynamically in this panel.'}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAB 4: MEDICAL VAULT & UPLOAD CENTER */}
        {activeTab === 'vault' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            {/* Disclaimer */}
            <div className="p-4 border border-emerald-500/10 bg-emerald-950/10 rounded-xl flex items-start gap-3">
              <Shield className="size-5 text-emerald-500 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">{isAr ? 'خزانة سرية مشفرة بالكامل' : '100% Secure Encrypted Clinical Vault'}</p>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  {isAr 
                    ? 'هذا المستودع مشفر بالكامل ويدعم سياسات RLS الصارمة. لا يمكن لأي شخص أو مستخدم خارجي الوصول لملفاتك أو صورك الطبية المرفوعة. التفسيرات الطبية المولّدة بالذكاء الاصطناعي مخصصة للأغراض التثقيفية والإرشادية فقط وليست بديلاً للتشخيص الطبي المتخصص.'
                    : 'This repository is protected under rigorous RLS. Your scans, blood tests, or lab values are private to you. AI explanation tools decode jargon for support and informational discussions with your clinical doctors.'}
                </p>
              </div>
            </div>

            {/* Upload Area */}
            <Card className="border border-neutral-900 bg-neutral-950/40 backdrop-blur-md">
              <CardContent className="pt-6">
                <div
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  className={cn(
                    "flex flex-col items-center justify-center border border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-300",
                    dragActive
                      ? "border-emerald-500 bg-emerald-950/10 shadow-[0_0_15px_rgba(16,185,129,0.1)]"
                      : "border-neutral-800 bg-neutral-900/15 hover:border-neutral-700 hover:bg-neutral-900/30"
                  )}
                  onClick={() => {
                    const input = document.createElement('input')
                    input.type = 'file'
                    input.accept = 'image/png,image/jpeg,image/webp,image/gif,application/pdf'
                    input.onchange = (e) => handleFileSelect(e as any)
                    input.click()
                  }}
                >
                  <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-950/40 border border-emerald-500/20 text-emerald-400 mb-3 shadow-[0_0_10px_rgba(16,185,129,0.1)]">
                    <UploadCloud className="size-6 animate-pulse" />
                  </div>
                  <h3 className="text-xs font-bold text-neutral-200">{isAr ? 'اسحب وأفلت مستنداتك الطبية هنا' : 'Drag & Drop your medical scans or lab sheets'}</h3>
                  <p className="text-[10px] text-neutral-400 mt-1 max-w-xs mx-auto leading-relaxed">
                    {isAr 
                      ? 'يدعم صور الأشعة والتحاليل الروتينية (PDF, PNG, JPG) بحد أقصى 5 ميجابايت للملف.' 
                      : 'Supports MRI scans, routine blood works and prescriptions (PDF, PNG, JPG up to 5MB)'}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* List of uploaded documents */}
            <Card className="border border-neutral-900 bg-neutral-950/40 backdrop-blur-md">
              <CardHeader className="border-b border-neutral-900">
                <CardTitle className="text-sm font-bold text-neutral-200 flex items-center gap-2">
                  <ClipboardList className="size-4 text-emerald-500" />
                  {isAr ? 'المستندات والتقارير المرفوعة' : 'Your Secure Uploaded Documents'}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-4">
                {medicalReportsList.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {medicalReportsList.map(report => {
                      const isPdf = report.fileType.includes('pdf')
                      return (
                        <Card key={report.id} className="border border-neutral-900 bg-neutral-900/20 overflow-hidden hover:border-neutral-800 transition-all flex flex-col justify-between">
                          <div className="p-4 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                <div className="size-9 rounded-lg bg-neutral-950 flex items-center justify-center shrink-0 border border-neutral-800 text-emerald-400">
                                  {isPdf ? <FileText className="size-5" /> : <Camera className="size-5" />}
                                </div>
                                <div className="min-w-0">
                                  <h4 className="text-xs font-bold text-neutral-200 truncate leading-snug">{report.title}</h4>
                                  <span className="text-[9px] text-neutral-500 font-bold block mt-0.5 uppercase tracking-wider">{report.reportType}</span>
                                </div>
                              </div>
                              <button
                                onClick={() => handleDeleteReport(report.id)}
                                className="text-neutral-500 hover:text-red-400 p-1 hover:bg-neutral-900/60 rounded-md transition-all shrink-0"
                                title={isAr ? 'حذف' : 'Delete'}
                              >
                                <Trash className="size-3.5" />
                              </button>
                            </div>

                            {report.notes && (
                              <p className="text-[10px] text-neutral-400 leading-normal border-t border-neutral-900/60 pt-1.5 italic">
                                &ldquo;{report.notes}&rdquo;
                              </p>
                            )}
                          </div>

                          <div className="border-t border-neutral-900/60 bg-neutral-950/20 p-2.5 flex items-center justify-between gap-2">
                            <a
                              href={report.fileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[10px] font-bold text-emerald-500 hover:text-emerald-400 flex items-center gap-1"
                            >
                              <Download className="size-3" />
                              {isAr ? 'عرض الملف' : 'View File'}
                            </a>
                            <Button
                              onClick={() => handleExplainJargon(report)}
                              size="sm"
                              className="h-7 text-[10px] bg-emerald-500 hover:bg-emerald-600 text-neutral-950 font-bold px-2 rounded-md"
                            >
                              <Sparkles className="size-3 gap-1 shrink-0" />
                              {report.analysisResult ? (isAr ? 'عرض التحليل' : 'AI Explanation') : (isAr ? 'تحليل الذكاء' : 'AI Explain Jargon')}
                            </Button>
                          </div>
                        </Card>
                      )
                    })}
                  </div>
                ) : (
                  <div className="text-center py-12 px-4 space-y-4">
                    <div className="mx-auto flex size-14 items-center justify-center rounded-full border border-neutral-800 bg-neutral-900/40">
                      <FileText className="size-7 text-neutral-500" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-neutral-300">{isAr ? 'الخزانة الطبية فارغة' : 'Medical Vault Is Clean'}</h3>
                      <p className="text-xs text-neutral-400 max-w-sm mx-auto leading-relaxed">
                        {isAr 
                          ? 'ارفع سجلات التحاليل أو مستندات الأشعة وتوصيف العلاج، وسيقوم المساعد الذكي بتفسير المصطلحات الطبية الشائعة ومساعدتك على فهم مؤشراتك الصحية.' 
                          : 'Upload lab test PDFs, radiology sheets, or clinic prescriptions to receive friendly AI descriptions explaining abbreviations.'}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* CONFIRM UPLOAD DIALOG */}
      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent className="sm:max-w-md p-6 border border-emerald-500/20 bg-neutral-950/95 backdrop-blur-md rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-sm font-bold text-emerald-400 flex items-center gap-2">
              <UploadCloud className="size-4.5" />
              {isAr ? 'تأكيد وحفظ المستند الطبي' : 'Save Document to Medical Vault'}
            </DialogTitle>
            <DialogDescription className="text-neutral-400 text-xs mt-1">
              {isAr ? 'حدد تصنيف المستند وعنوانه المناسب لتسهيل رصده لاحقاً.' : 'Assign classification and optional notes to catalog document correctly.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-3">
            <div className="grid gap-1.5">
              <Label htmlFor="upload-title" className="text-xs font-semibold text-neutral-300">{isAr ? 'عنوان المستند / التقرير:' : 'Document Title:'}</Label>
              <Input
                id="upload-title"
                value={uploadTitle}
                onChange={e => setUploadTitle(e.target.value)}
                className="bg-neutral-900/60 border-neutral-800 text-neutral-100 text-xs focus:border-emerald-500"
                placeholder={isAr ? 'مثال: تحليل الدم الروتيني 2026' : 'e.g. Routine Blood Test 2026'}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="report-type-select" className="text-xs font-semibold text-neutral-300">{isAr ? 'تصنيف المستند الطبي:' : 'Document Classification:'}</Label>
              <select
                id="report-type-select"
                value={uploadReportType}
                onChange={e => setUploadReportType(e.target.value)}
                className="w-full p-2.5 rounded-lg border border-neutral-800 bg-neutral-900 text-neutral-200 text-xs outline-none focus:border-emerald-500 transition-all cursor-pointer"
              >
                {['Laboratory Report', 'Medical Image / Scan', 'Prescription', 'Clinic Summary / Note', 'Other Document'].map(opt => (
                  <option key={opt} value={opt} className="text-neutral-200 bg-neutral-900">
                    {isAr
                      ? opt === 'Laboratory Report' ? 'تقرير تحليل مخبري' : opt === 'Medical Image / Scan' ? 'صورة أشعة / MRI' : opt === 'Prescription' ? 'وصفة علاجية / روشتة' : opt === 'Clinic Summary / Note' ? 'تقرير طبيب / عيادة' : 'مستند صحي آخر'
                      : opt
                    }
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="upload-notes" className="text-xs font-semibold text-neutral-300">{isAr ? 'ملاحظات أو تعليق إضافي:' : 'Additional Notes / Context:'}</Label>
              <Textarea
                id="upload-notes"
                value={uploadNotes}
                onChange={e => setUploadNotes(e.target.value)}
                className="bg-neutral-900/60 border-neutral-800 text-neutral-100 text-xs focus:border-emerald-500 resize-none h-16"
                placeholder={isAr ? 'مثال: قياسات الغدة الدرقية وهرمون النشاط' : 'e.g. TSH measurements and thyroid levels'}
              />
            </div>
          </div>
          <DialogFooter className="flex justify-between items-center border-t border-neutral-900 pt-3 gap-2">
            <Button
              variant="ghost"
              type="button"
              className="text-xs text-neutral-400 hover:text-neutral-200 h-9"
              onClick={() => {
                setUploadDialogOpen(false)
                setUploadFile(null)
              }}
              disabled={isUploadingReport}
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </Button>
            <Button
              onClick={handleUploadReport}
              disabled={isUploadingReport || !uploadTitle.trim()}
              className="bg-emerald-500 hover:bg-emerald-600 text-neutral-950 font-bold h-9 rounded-lg px-4 text-xs"
            >
              {isUploadingReport ? (
                <Loader2 className="size-3.5 animate-spin text-neutral-950" />
              ) : (
                isAr ? 'تأكيد وحفظ المستند' : 'Confirm & Save'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* JARGON EXPLANATION DISPLAY MODAL */}
      <Dialog open={explanationDialogOpen} onOpenChange={setExplanationDialogOpen}>
        <DialogContent className="sm:max-w-xl p-6 border border-emerald-500/20 bg-neutral-950/95 backdrop-blur-md rounded-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader className="pb-3 border-b border-neutral-900">
            <DialogTitle className="text-sm font-bold text-emerald-400 flex items-center gap-2">
              <Sparkles className="size-4.5 animate-pulse" />
              {isAr ? `تفسير الذكاء الاصطناعي للمصطلحات: ${selectedReportForExplanation?.title}` : `AI Clinical Translation: ${selectedReportForExplanation?.title}`}
            </DialogTitle>
          </DialogHeader>

          <div className="py-4 space-y-4">
            {isExplainingJargon ? (
              <div className="flex flex-col items-center justify-center py-12 space-y-4">
                <Loader2 className="size-8 animate-spin text-emerald-500" />
                <div className="text-center space-y-1">
                  <p className="text-xs font-bold text-neutral-200">{isAr ? 'جاري تحليل المستند وتفسير المصطلحات الطبية...' : 'Decoding jargon and parameters via supportive AI model...'}</p>
                  <p className="text-[10px] text-neutral-500">{isAr ? 'يستغرق هذا بضع ثوانٍ لتأمين صياغة متكاملة باللغتين العربية والإنجليزية.' : 'Taking a few seconds to build RTL Arabic & English friendly descriptions.'}</p>
                </div>
              </div>
            ) : (
              <div className="text-xs text-neutral-300 leading-relaxed whitespace-pre-line prose prose-invert max-w-none font-medium">
                {explanationText}
              </div>
            )}
          </div>

          <DialogFooter className="border-t border-neutral-900 pt-3 flex justify-end">
            <Button
              onClick={() => setExplanationDialogOpen(false)}
              className="bg-emerald-500 hover:bg-emerald-600 text-neutral-950 font-bold px-4 h-9 rounded-lg text-xs"
            >
              {isAr ? 'إغلاق النافذة' : 'Close Vault'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Floating Scroll Assistant Bar */}
      <div className={cn("fixed bottom-6 z-50 flex flex-col gap-2", isRTL ? "left-6" : "right-6")}>
        <Button
          onClick={scrollToTop}
          size="icon"
          variant="outline"
          className="size-10 rounded-full border-neutral-800 bg-neutral-950/80 backdrop-blur-md text-emerald-400 hover:text-emerald-300 hover:border-emerald-500/50 shadow-lg hover:scale-105 transition-all flex items-center justify-center cursor-pointer"
          title={isAr ? "صعود للأعلى" : "Scroll to Top"}
        >
          <ArrowUp className="size-5" />
        </Button>
        <Button
          onClick={scrollToBottom}
          size="icon"
          variant="outline"
          className="size-10 rounded-full border-neutral-800 bg-neutral-950/80 backdrop-blur-md text-emerald-400 hover:text-emerald-300 hover:border-emerald-500/50 shadow-lg hover:scale-105 transition-all flex items-center justify-center cursor-pointer"
          title={isAr ? "نزول للأسفل" : "Scroll to Bottom"}
        >
          <ArrowDown className="size-5" />
        </Button>
      </div>
      </div>
    </div>
  )
}

