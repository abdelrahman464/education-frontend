type Props = {
  code: string
  groupCode: string
  qr: string
  groupName?: string
}

export default function StudentCard({ code, groupCode, qr, groupName }: Props) {
  return (
    <article className="student-card card p-5">
      <p className="text-sm text-teal">بطاقة الطالب</p>
      <h2 className="mt-1 text-3xl font-bold tracking-wider text-navy">{code}</h2>
      <p className="mt-1 text-lg text-slate-600">المجموعة {groupCode}</p>
      {groupName ? <p className="text-slate-600">{groupName}</p> : null}
      <img src={qr} alt={`رمز ${code}`} className="mx-auto mt-4 h-40 w-40 sm:h-44 sm:w-44" />
    </article>
  )
}
