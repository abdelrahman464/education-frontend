import { useMutation, useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api, ApiError } from '../api/client'
import { setStudentSession, takePendingLesson } from '../auth/storage'
import {
  cameraErrorMessage,
  decodeQrFromFile,
  decodeQrFromVideo,
  extractStudentCode,
} from '../qr/decode'

type PublicGroup = { code: string; name: string }
type LoginResponse = { token: string; student: { code: string; groupCode: string } }

export default function GroupLoginPage() {
  const { groupCode = '' } = useParams()
  const navigate = useNavigate()
  const [studentCode, setStudentCode] = useState('')
  const [error, setError] = useState('')
  const [scanError, setScanError] = useState('')
  const [scanHint, setScanHint] = useState('')
  const [readingPhoto, setReadingPhoto] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [scanning, setScanning] = useState(false)

  const groupQuery = useQuery({
    queryKey: ['public-group', groupCode],
    queryFn: () => api<PublicGroup>(`/public/groups/${groupCode}`),
  })

  const login = useMutation({
    mutationFn: (code: string) =>
      api<LoginResponse>('/auth/student/login', {
        body: { groupCode, studentCode: code },
      }),
    onSuccess: (data) => {
      setStudentSession(data.token, data.student.groupCode)
      navigate(takePendingLesson() || '/home')
    },
    onError: (err: unknown) => {
      setError(err instanceof ApiError ? err.message : 'تعذر تسجيل الدخول')
    },
  })

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setScanning(false)
  }

  async function startCamera() {
    setScanError('')
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setScanError(cameraErrorMessage(null))
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' } },
      })
      streamRef.current = stream
      setScanning(true)
    } catch (err) {
      setScanError(cameraErrorMessage(err))
    }
  }

  useEffect(() => {
    if (!scanning) {
      return
    }
    const video = videoRef.current
    const stream = streamRef.current
    if (!video || !stream) {
      return
    }
    video.srcObject = stream
    void video.play()
    let timer = 0
    let stopped = false
    const tick = () => {
      if (stopped || !videoRef.current || !canvasRef.current) {
        return
      }
      const raw = decodeQrFromVideo(videoRef.current, canvasRef.current)
      const code = raw ? extractStudentCode(raw) : null
      if (code) {
        setStudentCode(code)
        stopCamera()
        return
      }
      timer = window.setTimeout(tick, 250)
    }
    timer = window.setTimeout(tick, 250)
    return () => {
      stopped = true
      window.clearTimeout(timer)
    }
  }, [scanning])

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop())
    }
  }, [])

  async function onCapture(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) {
      return
    }
    setScanError('')
    setScanHint('')
    setReadingPhoto(true)
    try {
      const raw = await decodeQrFromFile(file)
      const code = raw ? extractStudentCode(raw) : null
      if (!code) {
        setScanError('لم يظهر رمز QR في الصورة. صوّر المربع على بطاقة الطالب، أو اكتب الكود يدوياً.')
        return
      }
      setStudentCode(code)
      setScanHint(`تم قراءة الكود ${code}. جاري الدخول...`)
      login.mutate(code)
    } catch {
      setScanError('تعذر قراءة الصورة. صوّر رمز QR بوضوح، أو اكتب الكود يدوياً.')
    } finally {
      setReadingPhoto(false)
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    login.mutate(studentCode)
  }

  if (groupQuery.isLoading) {
    return <StatusScreen text="جاري التحميل..." />
  }

  if (groupQuery.isError) {
    return <StatusScreen text="رمز المجموعة غير صحيح. امسح رمز مجموعتك مرة أخرى." />
  }

  if (error) {
    return (
      <main className="student-shell flex flex-col justify-center text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-600 text-3xl text-white">
          ×
        </div>
        <h1 className="mt-5 text-2xl font-bold">{error}</h1>
        <p className="mt-3 leading-8 text-slate-600">تأكد من أنك مسحت رمز مجموعتك، أو اسأل المعلم.</p>
        <button type="button" className="btn btn-navy mt-10 w-full" onClick={() => setError('')}>
          المحاولة مرة أخرى
        </button>
      </main>
    )
  }

  return (
    <main className="student-shell flex flex-col justify-center">
      <section>
        <div className="rounded-2xl bg-navy px-4 py-5 text-center text-white">
          <p className="text-sm text-white/75">الهندسة الفراغية · الصف الثاني الثانوي</p>
          <h1 className="mt-2 text-2xl font-bold">المجموعة {groupQuery.data?.code}</h1>
        </div>
        <form className="mt-8 space-y-4" onSubmit={onSubmit}>
          <label className="block">
            <span className="mb-1 block text-2xl font-bold">أدخل كودك</span>
            <span className="mb-3 block text-slate-600">الكود المكتوب في بطاقتك</span>
            <input
              className="h-14 text-center text-2xl tracking-[0.2em]"
              value={studentCode}
              onChange={(event) => setStudentCode(event.target.value.toUpperCase())}
              placeholder="ST-XXXX"
              autoCapitalize="characters"
              autoComplete="off"
            />
          </label>
          <button
            type="submit"
            disabled={login.isPending || studentCode.trim().length < 4}
            className="btn btn-teal w-full disabled:opacity-60"
          >
            {login.isPending ? 'جاري الدخول...' : 'دخول'}
          </button>
        </form>
        {scanning ? (
          <div className="mt-4">
            <video
              ref={videoRef}
              className="w-full rounded-xl bg-black"
              muted
              playsInline
              autoPlay
            />
            <canvas ref={canvasRef} className="hidden" />
            <button type="button" className="btn btn-ghost mt-3 w-full" onClick={stopCamera}>
              إيقاف الكاميرا
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn-ghost mt-3 w-full" onClick={() => void startCamera()}>
            امسح بطاقتك بالكاميرا
          </button>
        )}
        <label className="btn btn-ghost relative mt-3 w-full cursor-pointer overflow-hidden">
          {readingPhoto ? 'جاري قراءة رمز QR...' : 'صوّر رمز QR في البطاقة'}
          <input
            className="file-overlay"
            type="file"
            accept="image/*"
            aria-label="صوّر رمز QR في البطاقة"
            disabled={readingPhoto || login.isPending}
            onChange={(event) => void onCapture(event)}
          />
        </label>
        <p className="mt-2 text-sm leading-7 text-slate-600">
          صوّر المربع الأسود والأبيض على بطاقة الطالب، ثم اختر الصورة. الكود المكتوب لا يُقرأ من الصورة.
        </p>
        {scanHint ? <p className="mt-3 text-sm text-teal">{scanHint}</p> : null}
        {scanError ? <p className="mt-3 text-sm text-red-700">{scanError}</p> : null}
      </section>
    </main>
  )
}

function StatusScreen({ text }: { text: string }) {
  return (
    <main className="student-shell flex items-center">
      <p className="card w-full p-6 text-center">{text}</p>
    </main>
  )
}
