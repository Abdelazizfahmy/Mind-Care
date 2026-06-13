'use client'

import React, { useEffect,useState } from 'react'

import {
  AlertTriangle,
  BookOpen,
  Clock,
  Heart,
  Info,
  MapPin,
  PhoneCall,
  Pill,
  Plus,
  Search,
  Shield,
  Trash2} from 'lucide-react'
import { toast } from 'sonner'

import { useLanguage } from '@/lib/contexts/language-context'

import { Button } from '@/components/ui/button'

interface Medication {
  id: string
  medicationName: string
  dosage: string
  frequency: string
  startDate: string | null
  isActive: boolean
}

interface InteractionItem {
  medicationA: string
  medicationB: string
  severity: 'minor' | 'moderate' | 'major' | 'contraindicated'
  mechanism: string
  clinicalEffect: string
  management: string
  sources?: { name: string; url: string }[]
}

interface Facility {
  id: string
  facilityName: string
  serviceType: string
  address: string
  phone: string
  distanceMiles: number
}

export default function PharmacologyPage() {
  const { t, isRTL } = useLanguage()
  const [medicationsList, setMedicationsList] = useState<Medication[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<{ name: string; rxcui: string }[]>([])
  const [checkingSearch, setCheckingSearch] = useState(false)

  // Add Med Form
  const [selectedMedName, setSelectedMedName] = useState('')
  const [dosage, setDosage] = useState('')
  const [frequency, setFrequency] = useState('')

  // Interaction results
  const [checkingInteractions, setCheckingInteractions] = useState(false)
  const [interactionResults, setInteractionResults] = useState<{
    checkedCount: number
    foundCount: number
    items: InteractionItem[]
  } | null>(null)

  // Facilities locator
  const [facilities, setFacilities] = useState<Facility[]>([])
  const [zipCode, setZipCode] = useState('11511')
  const [searchingFacilities, setSearchingFacilities] = useState(false)

  const fetchMedications = async () => {
    try {
      const res = await fetch('/api/medications')
      if (res.ok) {
        const list = await res.json()
        setMedicationsList(list)
      }
    } catch (err) {
      console.error('Error fetching meds:', err)
    }
  }

  const fetchFacilities = async () => {
    try {
      setSearchingFacilities(true)
      const res = await fetch(`/api/services/locator?zipCode=${zipCode}`)
      if (res.ok) {
        const data = await res.json()
        setFacilities(data)
      }
    } catch (err) {
      console.error('Error fetching facilities:', err)
    } finally {
      setSearchingFacilities(false)
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchMedications()

    fetchFacilities()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleSearchChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setSearchQuery(val)
    if (val.trim().length < 2) {
      setSearchResults([])
      return
    }

    try {
      setCheckingSearch(true)
      const res = await fetch(`/api/drugs/search?q=${encodeURIComponent(val)}`)
      if (res.ok) {
        const data = await res.json()
        setSearchResults(data)
      }
    } catch (err) {
      console.error('Error searching catalog:', err)
    } finally {
      setCheckingSearch(false)
    }
  }

  const selectSuggestedDrug = (name: string) => {
    setSelectedMedName(name)
    setSearchQuery('')
    setSearchResults([])
  }

  const handleAddMedication = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedMedName) {
      toast.error(isRTL ? 'الرجاء اختيار أو كتابة اسم الدواء أولاً' : 'Please select or enter medication name first')
      return
    }

    try {
      const res = await fetch('/api/medications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          medicationName: selectedMedName,
          dosage,
          frequency
        })
      })

      if (res.ok) {
        toast.success(isRTL ? 'تم تشفير وحفظ الدواء بأمان في ملفك!' : 'Medication encrypted and saved securely!')
        setSelectedMedName('')
        setDosage('')
        setFrequency('')
        fetchMedications()
      } else {
        toast.error('Failed to save medication')
      }
    } catch (err) {
      console.error('Error adding med:', err)
      toast.error('An error occurred while saving')
    }
  }

  const handleDeleteMedication = async (id: string) => {
    try {
      const res = await fetch(`/api/medications?id=${id}`, {
        method: 'DELETE'
      })
      if (res.ok) {
        toast.success(isRTL ? 'تم إزالة الدواء بنجاح' : 'Medication removed')
        fetchMedications()
      } else {
        toast.error('Failed to remove medication')
      }
    } catch (err) {
      console.error('Error deleting med:', err)
      toast.error('An error occurred while deleting')
    }
  }

  const checkMyMedicationsInteractions = async () => {
    if (medicationsList.length < 2) {
      toast.error(isRTL ? 'الرجاء إضافة دواءين على الأقل للتحقق من التداخلات' : 'Please add at least 2 medications to check for interactions')
      return
    }

    try {
      setCheckingInteractions(true)
      const names = medicationsList.map(m => m.medicationName)
      const res = await fetch('/api/drugs/interaction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ medications: names })
      })

      if (res.ok) {
        const results = await res.json()
        setInteractionResults(results.interactions || { checkedCount: 0, foundCount: 0, items: [] })
        if (results.interactions?.foundCount > 0) {
          toast.warning(isRTL ? `تم العثور على ${results.interactions.foundCount} تداخلات دوائية محتملة!` : `Found ${results.interactions.foundCount} potential drug interactions!`)
        } else {
          toast.success(isRTL ? 'لا يوجد تداخلات دوائية مسجلة بين أدويتك.' : 'No interactions found between your medications.')
        }
      }
    } catch (err) {
      console.error('Error checking interactions:', err)
      toast.error('Failed to perform interaction check')
    } finally {
      setCheckingInteractions(false)
    }
  }

  const getSeverityBadge = (sev: string) => {
    if (sev === 'contraindicated') return 'bg-rose-500/10 text-rose-500 border-rose-500/20 font-bold uppercase animate-pulse'
    if (sev === 'major') return 'bg-orange-500/10 text-orange-500 border-orange-500/20'
    if (sev === 'moderate') return 'bg-amber-500/10 text-amber-500 border-amber-500/20'
    return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
  }

  return (
    <div className="flex-1 overflow-y-auto bg-gradient-to-br from-background via-muted/20 to-background p-6 md:p-10">
      <div className="max-w-6xl mx-auto flex flex-col gap-8">
        
        {/* Header */}
        <div className="border-b border-border/40 pb-6">
          <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
            <Pill className="size-8 text-primary" />
            <span>{isRTL ? 'مركز الأدوية والسلامة الصيدلانية' : 'Pharmacology & Safety Center'}</span>
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {isRTL 
              ? 'تتبع أدويتك بأمان تام، تحقق من تفاعلاتها الطبية من واقع الأبحاث السريرية وقواعد بيانات FDA.' 
              : 'Securely manage your prescriptions, screen for PubMed-cited drug interactions, and access crisis clinics.'}
          </p>
        </div>

        {/* Legal Disclaimer */}
        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4 flex gap-3">
          <Info className="size-5 text-amber-500 shrink-0 mt-0.5" />
          <p className="text-xs text-muted-foreground leading-normal">
            <strong>{isRTL ? 'إخلاء مسؤولية طبي هام: ' : 'Important Clinical Disclaimer: '}</strong>
            {isRTL 
              ? 'هذه الأداة مخصصة للفحص والتعليم فقط. المعلومات الواردة لا تغني بأي حال من الأحوال عن الاستشارة الطبية المتخصصة، أو تشخيص الطبيب، أو العلاج. استشر طبيبك دائماً قبل اتخاذ أي قرار يتعلق بجرعات الأدوية أو بدء/إيقاف استخدامها.'
              : 'This tool is for screening and educational purposes only. It does not replace professional medical advice, diagnosis, or treatment. Always consult your prescribing physician before altering dosage or starting/stopping medication.'}
          </p>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Left Column: Manage Meds (Encrypted at rest) */}
          <div className="md:col-span-1 flex flex-col gap-6">
            <div className="rounded-3xl border border-border/40 bg-background/60 backdrop-blur-md p-6 shadow-sm flex flex-col gap-5">
              
              <div className="flex items-center gap-2 border-b border-border/30 pb-3">
                <Shield className="size-5 text-primary" />
                <h2 className="font-bold text-base text-foreground">
                  {isRTL ? 'قائمة أدويتي المشفرة' : 'My Secure Medications'}
                </h2>
              </div>

              {/* Add Med Form */}
              <form onSubmit={handleAddMedication} className="flex flex-col gap-4">
                
                {/* Autocomplete Search input */}
                <div className="flex flex-col gap-1.5 relative">
                  <label className="text-xs font-semibold text-muted-foreground">{isRTL ? 'اسم الدواء (البحث):' : 'Drug Name (RxNorm search):'}</label>
                  <div className="relative flex items-center">
                    <input
                      type="text"
                      value={selectedMedName || searchQuery}
                      onChange={(e) => {
                        if (selectedMedName) setSelectedMedName('')
                        handleSearchChange(e)
                      }}
                      placeholder={isRTL ? 'مثال: Fluoxetine, Aspirin...' : 'e.g. Fluoxetine, Aspirin...'}
                      className="w-full text-sm pl-9 pr-3 py-2.5 bg-muted/20 border border-border/30 rounded-2xl focus:outline-none focus:border-primary"
                    />
                    <Search className="size-4 text-muted-foreground absolute left-3" />
                  </div>

                  {/* Suggestion list */}
                  {searchResults.length > 0 && (
                    <div className="absolute top-full left-0 right-0 z-10 bg-background border border-border/50 rounded-2xl shadow-xl mt-1.5 max-h-40 overflow-y-auto p-1 flex flex-col gap-0.5">
                      {searchResults.map((drug) => (
                        <button
                          type="button"
                          key={drug.rxcui}
                          onClick={() => selectSuggestedDrug(drug.name)}
                          className="text-left text-xs px-3 py-2 rounded-xl hover:bg-muted/40 transition-colors w-full truncate font-medium text-foreground"
                        >
                          {drug.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Dosage & Frequency */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-muted-foreground">{isRTL ? 'الجرعة:' : 'Dosage:'}</label>
                    <input
                      type="text"
                      value={dosage}
                      onChange={(e) => setDosage(e.target.value)}
                      placeholder="e.g. 20mg"
                      className="w-full text-sm px-3 py-2.5 bg-muted/20 border border-border/30 rounded-2xl focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-muted-foreground">{isRTL ? 'التكرار اليومي:' : 'Frequency:'}</label>
                    <input
                      type="text"
                      value={frequency}
                      onChange={(e) => setFrequency(e.target.value)}
                      placeholder="e.g. Once daily"
                      className="w-full text-sm px-3 py-2.5 bg-muted/20 border border-border/30 rounded-2xl focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full rounded-2xl py-3 font-semibold mt-1 bg-primary text-primary-foreground">
                  {isRTL ? 'إضافة وتشفير' : 'Add & Encrypt'}
                </Button>
              </form>

              <div className="border-t border-border/20 my-1" />

              {/* Saved Meds list */}
              <div className="flex flex-col gap-3 max-h-60 overflow-y-auto pr-1">
                {medicationsList.length > 0 ? (
                  medicationsList.map((med) => (
                    <div key={med.id} className="p-3 rounded-2xl bg-muted/20 border border-border/10 flex items-center justify-between gap-3 group">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="size-8 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
                          <Pill className="size-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-sm font-semibold text-foreground truncate block">{med.medicationName}</span>
                          <span className="text-[10px] text-muted-foreground leading-none block mt-0.5">
                            {med.dosage || '--'} | {med.frequency || '--'}
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleDeleteMedication(med.id)}
                        className="text-muted-foreground hover:text-rose-500 p-1.5 rounded-xl hover:bg-rose-500/10 transition-all shrink-0"
                        title="Delete Prescription"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6 text-xs text-muted-foreground">
                    {isRTL ? 'لا يوجد أدوية مسجلة بعد.' : 'No secured medications logged.'}
                  </div>
                )}
              </div>

              {medicationsList.length >= 2 && (
                <Button
                  onClick={checkMyMedicationsInteractions}
                  disabled={checkingInteractions}
                  variant="outline"
                  className="w-full rounded-2xl py-3 font-semibold border-primary/30 text-primary hover:bg-primary/5 shrink-0"
                >
                  {checkingInteractions 
                    ? (isRTL ? 'جاري التحقق...' : 'Checking interactions...') 
                    : (isRTL ? 'فحص التداخلات الدوائية' : 'Check for Interactions')}
                </Button>
              )}

            </div>
          </div>

          {/* Right Column: Interaction check results & local locator */}
          <div className="md:col-span-2 flex flex-col gap-6">
            
            {/* Interaction results display */}
            <div className="rounded-3xl border border-border/40 bg-background/60 backdrop-blur-md p-6 shadow-sm flex flex-col gap-4">
              <h3 className="text-sm font-semibold text-muted-foreground border-b border-border/30 pb-3 flex items-center justify-between">
                <span>{isRTL ? 'نتائج فحص التفاعلات الدوائية المتكاملة' : 'Drug Interaction Results'}</span>
                <span className="text-[10px] bg-primary/10 text-primary px-2.5 py-0.5 rounded-full font-medium">
                  {isRTL ? 'PubMed & openFDA متصل' : 'PubMed & openFDA Live'}
                </span>
              </h3>

              {interactionResults ? (
                <div className="flex flex-col gap-4">
                  <div className="flex justify-between items-center bg-muted/20 p-3 rounded-2xl border border-border/10 text-xs">
                    <span>{isRTL ? 'أزواج الأدوية التي تم فحصها: ' : 'Drug pairs checked: '} <strong>{interactionResults.checkedCount}</strong></span>
                    <span className="text-amber-500">
                      {isRTL ? 'التداخلات المحتملة المكتشفة: ' : 'Potential interactions flagged: '} <strong>{interactionResults.foundCount}</strong>
                    </span>
                  </div>

                  {interactionResults.items.length > 0 ? (
                    <div className="flex flex-col gap-4">
                      {interactionResults.items.map((item, idx) => (
                        <div key={idx} className="p-5 rounded-2xl border border-border/20 bg-muted/10 flex flex-col gap-3">
                          <div className="flex flex-wrap justify-between items-center gap-2">
                            <span className="font-semibold text-sm text-foreground">
                              {item.medicationA} + {item.medicationB}
                            </span>
                            <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-semibold border ${getSeverityBadge(item.severity)}`}>
                              {item.severity}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs border-t border-border/10 pt-3">
                            <div>
                              <strong className="text-muted-foreground">{isRTL ? 'آلية التفاعل: ' : 'Mechanism: '}</strong>
                              <p className="text-foreground/80 mt-0.5">{item.mechanism}</p>
                            </div>
                            <div>
                              <strong className="text-muted-foreground">{isRTL ? 'التأثير السريري: ' : 'Clinical Effect: '}</strong>
                              <p className="text-foreground/80 mt-0.5">{item.clinicalEffect}</p>
                            </div>
                            <div>
                              <strong className="text-muted-foreground">{isRTL ? 'التدبير والنصيحة: ' : 'Management: '}</strong>
                              <p className="text-foreground/80 mt-0.5 font-medium">{item.management}</p>
                            </div>
                          </div>

                          {item.sources && item.sources.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground mt-1.5 border-t border-border/10 pt-2.5">
                              <BookOpen className="size-3 text-primary" />
                              <span>{isRTL ? 'المرجع العلمي الموثق (PubMed): ' : 'Medical Citations (PubMed): '}</span>
                              {item.sources.map((src, sIdx) => (
                                <a
                                  key={sIdx}
                                  href={src.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-primary hover:underline font-medium"
                                >
                                  {src.name.length > 30 ? src.name.substring(0, 30) + '...' : src.name}
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-xs text-muted-foreground">
                      {isRTL ? 'لا يوجد تفاعلات مسجلة. حافظ على تتبع حالتك.' : 'No interactions recorded between checked drugs.'}
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12 text-xs text-muted-foreground border border-dashed border-border rounded-3xl flex flex-col items-center gap-3">
                  <Pill className="size-12 text-muted/30" />
                  <span>
                    {isRTL 
                      ? 'أضف دواءين على الأقل وانقر على زر الفحص لتشغيل تحليل التداخلات الذكي.' 
                      : 'Add medications on the left and check for interactions to load active medical screening.'}
                  </span>
                </div>
              )}
            </div>

            {/* Local Facilities & Emergency Locator (SAMHSA & Egypt / Arab countries helper) */}
            <div id="hotlines" className="rounded-3xl border border-border/40 bg-background/60 backdrop-blur-md p-6 shadow-sm flex flex-col gap-4">
              <h3 className="text-sm font-semibold text-muted-foreground border-b border-border/30 pb-3 flex items-center justify-between">
                <span>{isRTL ? 'الدعم النفسي العاجل والمراكز الطبية' : 'Emergency Helplines & Mental Support'}</span>
                <span className="text-[10px] bg-rose-500/10 text-rose-500 px-2 py-0.5 rounded-full font-medium uppercase tracking-wider flex items-center gap-1">
                  <PhoneCall className="size-2.5" />
                  <span>{isRTL ? 'مساعدة عاجلة 24/7' : 'Crisis Support 24/7'}</span>
                </span>
              </h3>

              {/* Local Arab hotlines */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Egypt */}
                <div className="p-4 rounded-2xl bg-rose-500/5 border border-rose-500/10 flex flex-col gap-2">
                  <strong className="text-xs text-rose-600 flex items-center gap-1.5">
                    <Heart className="size-3 fill-rose-500 text-rose-500" />
                    <span>{isRTL ? 'مصر (العاصمة وكافة المحافظات)' : 'Egypt Support Hotlines'}</span>
                  </strong>
                  <div className="text-xs text-foreground/80 flex flex-col gap-1 mt-1 font-medium">
                    <div className="flex justify-between">
                      <span>{isRTL ? 'الأمانة العامة للصحة النفسية: ' : 'Secretariat of Mental Health: '}</span>
                      <a href="tel:0808888332" className="text-primary hover:underline font-bold">080-8888-332</a>
                    </div>
                    <div className="flex justify-between">
                      <span>{isRTL ? 'الخط الساخن الحكومي الآخر: ' : 'Alternate Gov Support: '}</span>
                      <a href="tel:0220816831" className="text-primary hover:underline font-bold">02-2081-6831</a>
                    </div>
                    <div className="flex justify-between border-t border-border/10 pt-1 mt-1">
                      <span>{isRTL ? 'الجمعية المصرية لمكافحة الانتحار: ' : 'Befrienders Egypt: '}</span>
                      <a href="tel:+2027621602" className="text-primary hover:underline font-bold">+20 2 762 1602</a>
                    </div>
                  </div>
                </div>

                {/* Saudi Arabia & UAE */}
                <div className="p-4 rounded-2xl bg-rose-500/5 border border-rose-500/10 flex flex-col gap-2">
                  <strong className="text-xs text-rose-600 flex items-center gap-1.5">
                    <Heart className="size-3 fill-rose-500 text-rose-500" />
                    <span>{isRTL ? 'السعودية والإمارات ولبنان' : 'Saudi, UAE & Levantine Hotlines'}</span>
                  </strong>
                  <div className="text-xs text-foreground/80 flex flex-col gap-1 mt-1 font-medium">
                    <div className="flex justify-between">
                      <span>{isRTL ? 'المملكة العربية السعودية (الصحة): ' : 'Saudi Arabia (MoH): '}</span>
                      <a href="tel:937" className="text-primary hover:underline font-bold">937</a>
                    </div>
                    <div className="flex justify-between">
                      <span>{isRTL ? 'دولة الإمارات (الخط الوطني): ' : 'UAE (Hope Support): '}</span>
                      <a href="tel:8004673" className="text-primary hover:underline font-bold">800-4673</a>
                    </div>
                    <div className="flex justify-between border-t border-border/10 pt-1 mt-1">
                      <span>{isRTL ? 'لبنان (خط إمبراس الساخن): ' : 'Lebanon (Embrace Helpline): '}</span>
                      <a href="tel:1564" className="text-primary hover:underline font-bold">1564</a>
                    </div>
                  </div>
                </div>

              </div>

              {/* Local clinic search */}
              <div className="flex flex-col gap-3 mt-2 border-t border-border/20 pt-4">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <span className="text-xs font-semibold text-foreground/90 flex items-center gap-1.5">
                    <MapPin className="size-4 text-primary" />
                    <span>{isRTL ? 'ابحث عن أقرب عيادة ومستشفى علاج نفسي:' : 'Find Nearest Psychiatric / Substance Clinic:'}</span>
                  </span>
                  <div className="flex gap-2 w-full sm:w-auto shrink-0">
                    <input
                      type="text"
                      value={zipCode}
                      onChange={(e) => setZipCode(e.target.value)}
                      placeholder="Postal Code"
                      className="text-xs px-3 py-1.5 bg-muted/20 border border-border/30 rounded-xl focus:outline-none focus:border-primary w-24 text-center"
                    />
                    <Button onClick={fetchFacilities} size="sm" className="rounded-xl px-4 py-1">
                      {isRTL ? 'بحث' : 'Search'}
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2 max-h-40 overflow-y-auto pr-1">
                  {facilities.map((fac) => (
                    <div key={fac.id} className="p-3 rounded-xl bg-muted/15 border border-border/5 flex flex-col gap-1.5">
                      <strong className="text-xs text-foreground/90 truncate block">{fac.facilityName}</strong>
                      <span className="text-[10px] text-muted-foreground block truncate">{fac.address}</span>
                      <div className="flex justify-between text-[10px] text-primary mt-1 border-t border-border/5 pt-1.5">
                        <a href={`tel:${fac.phone}`} className="hover:underline font-bold flex items-center gap-1">
                          <PhoneCall className="size-2.5" />
                          <span>{fac.phone}</span>
                        </a>
                        <span className="font-medium">{fac.distanceMiles} miles</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </div>
        </div>

      </div>
    </div>
  )
}
