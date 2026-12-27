import { useMutation, useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api, ApiError } from '../api/client'
import { setStudentSession, takePendingLesson } from '../auth/storage'

type PublicGroup = { code: string; name: string }
type LoginResponse = { token: string; student: { code: string; groupCode: string } }

export default function GroupLoginPage() {
  const { groupCode = '' } = useParams()
  const navigate = useNavigate()
  const [studentCode, setStudentCode] = useState('')
  const [error, setError] = useState('')
  const [scanError, setScanError] = useState('')
  const videoRef = useRef<HTMLVideoElement>(null)
  const [scanning, setScanning] = useState(false)

  const groupQuery = useQuery({
    queryKey: ['public-group', groupCode],
    queryFn: () => api<PublicGroup>(`/public/groups/${groupCode}`),
  })

  const login = useMutation({
    mutationFn: () =>
      api<LoginResponse>('/auth/student/login', {
        body: { groupCode, studentCode },
      }),
    onSuccess: (data) => {
      setStudentSession(data.token, data.student.groupCode)
      navigate(takePendingLesson() || '/home')
    },
    onError: (err: unknown) => {
      setError(err instanceof ApiError ? err.message : 'تعذر تسجيل الدخول')
    },
  })

  useEffect(() => {
    if (!scanning) {
      return
    }
    let stream: MediaStream | null = null
    let timer = 0
    const start = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        })
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          await videoRef.current.play()
        }
        const Detector = (
          window as unknown as {
            BarcodeDetector?: new (opts: { formats: string[] }) => {
              detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]>
            }
          }
        ).BarcodeDetector
        if (!Detector) {
          setScanError('المسح غير متاح على هذا الجهاز. اكتب الكود يدوياً.')
          setScanning(false)
          return
        }
        const detector = new Detector({ formats: ['qr_code'] })
        const tick = async () => {
          if (!videoRef.current) {
            return
          }
          const codes = await detector.detect(videoRef.current)
          const value = codes[0]?.rawValue?.trim().toUpperCase()
          if (value?.startsWith('ST-')) {
            setStudentCode(value)
            setScanning(false)
            return
          }
          timer = window.setTimeout(() => {
            void tick()
          }, 400)
        }
        void tick()
      } catch {
        setScanError('تعذر فتح الكاميرا. اكتب الكود يدوياً.')
        setScanning(false)
      }
    }
    void start()
    return () => {
      window.clearTimeout(timer)
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [scanning])

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    login.mutate()
  }

  if (groupQuery.isLoading) {
    return <StatusScreen text="جاري التحميل..." />
  }

  if (groupQuery.isError) {
    return <StatusScreen text="رمز المجموعة غير صحيح. امسح رمز مجموعتك مرة أخرى." />
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-8">
      <section className="rounded-2xl bg-white p-6 shadow-sm">
        <p className="text-sm text-slate-500">الهندسة الفراغية · الصف الثاني الثانوي</p>
        <h1 className="mt-2 text-xl font-semibold">المجموعة {groupQuery.data?.code}</h1>
        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
          <label className="block">
            <span className="mb-2 block font-medium">أدخل كودك</span>
            <input
              className="h-12 w-full rounded-xl border border-slate-200 px-3 text-lg tracking-wider"
              value={studentCode}
              onChange={(event) => setStudentCode(event.target.value.toUpperCase())}
              placeholder="الكود المكتوب في بطاقتك"
              autoCapitalize="characters"
              autoComplete="off"
            />
          </label>
          {error ? (
            <div className="rounded-xl bg-red-50 p-3 text-red-800">
              <p className="font-medium">{error}</p>
              <p className="mt-1 text-sm">تأكد من أنك مسحت رمز مجموعتك، أو اسأل المعلم.</p>
              <button
                type="button"
                className="btn mt-3 rounded-xl bg-white px-4 text-navy"
                onClick={() => setError('')}
              >
                المحاولة مرة أخرى
              </button>
            </div>
          ) : null}
          <button
            type="submit"
            disabled={login.isPending || studentCode.trim().length < 4}
            className="btn w-full rounded-xl bg-teal px-4 font-semibold text-white disabled:opacity-60"
          >
            {login.isPending ? 'جاري الدخول...' : 'دخول'}
          </button>
        </form>
        <button
          type="button"
          className="btn mt-3 w-full rounded-xl border border-slate-200 px-4"
          onClick={() => {
            setScanError('')
            setScanning(true)
          }}
        >
          امسح بطاقتك بالكاميرا
        </button>
        {scanError ? <p className="mt-3 text-sm text-red-700">{scanError}</p> : null}
        {scanning ? (
          <video ref={videoRef} className="mt-4 w-full rounded-xl bg-black" muted playsInline />
        ) : null}
      </section>
    </main>
  )
}

function StatusScreen({ text }: { text: string }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-4">
      <p className="w-full rounded-2xl bg-white p-6 text-center shadow-sm">{text}</p>
    </main>
  )
}
