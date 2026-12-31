import {
  buildBox,
  buildComposite,
  buildConeLike,
  buildCylinderLike,
  buildFrustumPyramid,
  buildLines,
  buildPlanes,
  buildPlatonic,
  buildPrism,
  buildPyramid,
  buildRevolution,
  buildSphereLike,
  polygonArea,
} from '../builders'
import { computeSquarePyramid, squarePyramidDefaults, squarePyramidParams, squarePyramidSteps } from './squarePyramid'
import type { BuiltShape, FormulaLine, GuidedStep, ShapeMetrics, ShapeParamDef, ShapeParams } from '../types'

export type CatalogShape = {
  id: string
  title: string
  params: ShapeParamDef[]
  defaults: ShapeParams
  compute: (params: ShapeParams) => ShapeMetrics
  steps: GuidedStep[]
  hasNet: boolean
  formulas: (params: ShapeParams, metrics: ShapeMetrics) => FormulaLine[]
  build: (params: ShapeParams, metrics: ShapeMetrics) => BuiltShape
}

const PI = Math.PI

function steps(title: string, captions: [string, string, string]): GuidedStep[] {
  return [
    { id: 'parts', title: `أجزاء ${title}`, caption: captions[0], camera: [9, 6, 9], highlight: ['face', 'base', 'edge'] },
    { id: 'height', title: 'الارتفاع والقياسات', caption: captions[1], camera: [10, 3, 0.2], highlight: ['height', 'radius', 'base'] },
    { id: 'slant', title: 'القطع المميز', caption: captions[1], camera: [0.2, 3, 10], highlight: ['slant', 'radius', 'diameter'] },
    { id: 'area', title: 'المساحة', caption: captions[2], camera: [8, 8, 8], highlight: ['base', 'face'] },
    { id: 'volume', title: 'الحجم', caption: captions[2], camera: [9, 5, 7], highlight: ['base', 'height'] },
  ]
}

function line(text: string): FormulaLine {
  return { parts: [{ text }] }
}

function metric(partial: Partial<ShapeMetrics>): ShapeMetrics {
  return {
    slant: partial.slant ?? 0,
    baseArea: partial.baseArea ?? 0,
    lateralArea: partial.lateralArea ?? 0,
    totalArea: partial.totalArea ?? 0,
    volume: partial.volume ?? 0,
    extra: partial.extra,
  }
}

function n(value: number) {
  return Number(value.toFixed(1)).toString()
}

export const catalog: CatalogShape[] = [
  {
    id: 'squarePyramid',
    title: 'الهرم الرباعي المنتظم',
    params: squarePyramidParams,
    defaults: squarePyramidDefaults,
    compute: computeSquarePyramid,
    steps: squarePyramidSteps,
    hasNet: true,
    formulas: (params, metrics) => [
      line(`مساحة القاعدة = ${n(params.side)} × ${n(params.side)} = ${n(metrics.baseArea)} سم²`),
      line(`المساحة الجانبية = ½ × ${n(4 * params.side)} × ${n(metrics.slant)} = ${n(metrics.lateralArea)} سم²`),
      line(`المساحة الكلية = ${n(metrics.lateralArea)} + ${n(metrics.baseArea)} = ${n(metrics.totalArea)} سم²`),
      line(`الحجم = ⅓ × ${n(metrics.baseArea)} × ${n(params.height)} = ${n(metrics.volume)} سم³`),
    ],
    build: (params) => buildPyramid(params, 4),
  },
  {
    id: 'cube',
    title: 'المكعب',
    params: [{ key: 'side', label: 'طول الضلع', min: 2, max: 12, step: 0.5 }],
    defaults: { side: 4 },
    compute: (params) =>
      metric({
        baseArea: params.side ** 2,
        lateralArea: 4 * params.side ** 2,
        totalArea: 6 * params.side ** 2,
        volume: params.side ** 3,
      }),
    steps: steps('المكعب', [
      'المكعب له ستة أوجه مربعة متطابقة، واثنا عشر حرفاً متساوية.',
      'كل حرف يمثل طول الضلع، والارتفاع يساوي الضلع.',
      'المساحة الكلية = ٦ × الضلع²، والحجم = الضلع³.',
    ]),
    hasNet: true,
    formulas: (params, metrics) => [
      line(`المساحة الكلية = ٦ × ${n(params.side)}² = ${n(metrics.totalArea)} سم²`),
      line(`الحجم = ${n(params.side)}³ = ${n(metrics.volume)} سم³`),
    ],
    build: (params) => buildBox(params, true),
  },
  {
    id: 'cuboid',
    title: 'متوازي المستطيلات',
    params: [
      { key: 'length', label: 'الطول', min: 2, max: 14, step: 0.5 },
      { key: 'width', label: 'العرض', min: 2, max: 12, step: 0.5 },
      { key: 'height', label: 'الارتفاع', min: 2, max: 12, step: 0.5 },
    ],
    defaults: { length: 6, width: 4, height: 3 },
    compute: (params) =>
      metric({
        baseArea: params.length * params.width,
        lateralArea: 2 * (params.length + params.width) * params.height,
        totalArea: 2 * (params.length * params.width + params.length * params.height + params.width * params.height),
        volume: params.length * params.width * params.height,
      }),
    steps: steps('متوازي المستطيلات', [
      'له ستة أوجه مستطيلة، وكل وجهين متقابلين متطابقان.',
      'الطول والعرض يحددان القاعدة، والارتفاع يصل بين القاعدتين.',
      'الحجم = الطول × العرض × الارتفاع.',
    ]),
    hasNet: true,
    formulas: (params, metrics) => [
      line(`مساحة القاعدة = ${n(params.length)} × ${n(params.width)} = ${n(metrics.baseArea)} سم²`),
      line(`المساحة الكلية = ${n(metrics.totalArea)} سم²`),
      line(`الحجم = ${n(params.length)} × ${n(params.width)} × ${n(params.height)} = ${n(metrics.volume)} سم³`),
    ],
    build: (params) => buildBox(params),
  },
  ...prismShape('triangularPrism', 'المنشور الثلاثي القائم', 3),
  ...prismShape('squarePrism', 'المنشور الرباعي القائم', 4),
  ...prismShape('pentagonalPrism', 'المنشور الخماسي القائم', 5),
  ...prismShape('hexagonalPrism', 'المنشور السداسي القائم', 6),
  {
    id: 'obliquePrism',
    title: 'المنشور المائل',
    params: [
      { key: 'side', label: 'ضلع القاعدة', min: 2, max: 10, step: 0.5 },
      { key: 'height', label: 'الارتفاع العمودي', min: 2, max: 12, step: 0.5 },
      { key: 'shift', label: 'الميل', min: 0, max: 6, step: 0.5 },
    ],
    defaults: { side: 4, height: 6, shift: 2 },
    compute: (params) => {
      const baseArea = polygonArea(4, params.side)
      return metric({ baseArea, volume: baseArea * params.height, lateralArea: 4 * params.side * params.height, totalArea: 4 * params.side * params.height + 2 * baseArea })
    },
    steps: steps('المنشور المائل', [
      'القاعدتان متوازيتان ومتطابقتان، والأحرف الجانبية مائلة.',
      'الارتفاع هو العمود بين مستويي القاعدتين، وليس الحرف الجانبي.',
      'الحجم = مساحة القاعدة × الارتفاع العمودي.',
    ]),
    hasNet: false,
    formulas: (params, metrics) => [
      line(`مساحة القاعدة = ${n(metrics.baseArea)} سم²`),
      line(`الحجم = ${n(metrics.baseArea)} × ${n(params.height)} = ${n(metrics.volume)} سم³`),
    ],
    build: (params) => buildPrism(params, 4, true),
  },
  ...pyramidShape('triangularPyramid', 'الهرم الثلاثي المنتظم', 3),
  ...pyramidShape('pentagonalPyramid', 'الهرم الخماسي المنتظم', 5),
  ...pyramidShape('hexagonalPyramid', 'الهرم السداسي المنتظم', 6),
  {
    id: 'tetrahedron',
    title: 'الهرم الثلاثي المنتظم',
    params: [{ key: 'side', label: 'طول الحرف', min: 2, max: 10, step: 0.5 }],
    defaults: { side: 5 },
    compute: (params) => {
      const height = (Math.sqrt(6) / 3) * params.side
      const baseArea = (Math.sqrt(3) / 4) * params.side ** 2
      return metric({
        slant: (Math.sqrt(3) / 2) * params.side,
        baseArea,
        lateralArea: 3 * baseArea,
        totalArea: 4 * baseArea,
        volume: (params.side ** 3 * Math.sqrt(2)) / 12,
        extra: { height },
      })
    },
    steps: steps('رباعي الأوجه', [
      'رباعي الأوجه المنتظم هرم ثلاثي كل أوجهه مثلثات متطابقة.',
      'كل الأحرف متساوية، والارتفاع ينزل إلى مركز القاعدة.',
      'الحجم = (الحرف³ × √٢) / ١٢.',
    ]),
    hasNet: true,
    formulas: (params, metrics) => [
      line(`المساحة الكلية = ${n(metrics.totalArea)} سم²`),
      line(`الحجم = (${n(params.side)}³ × √٢) / ١٢ = ${n(metrics.volume)} سم³`),
    ],
    build: (params, metrics) => buildPyramid({ side: params.side, height: metrics.extra?.height ?? 4 }, 3),
  },
  {
    id: 'obliquePyramid',
    title: 'الهرم المائل',
    params: [
      { key: 'side', label: 'ضلع القاعدة', min: 2, max: 10, step: 0.5 },
      { key: 'height', label: 'الارتفاع العمودي', min: 2, max: 12, step: 0.5 },
      { key: 'shift', label: 'الميل', min: 0, max: 6, step: 0.5 },
    ],
    defaults: { side: 6, height: 5, shift: 2 },
    compute: (params) => {
      const baseArea = params.side ** 2
      return metric({ baseArea, volume: (baseArea * params.height) / 3 })
    },
    steps: steps('الهرم المائل', [
      'رأس الهرم المائل لا يقع فوق مركز القاعدة.',
      'الارتفاع هو العمود من الرأس إلى مستوى القاعدة.',
      'الحجم = ⅓ × مساحة القاعدة × الارتفاع العمودي.',
    ]),
    hasNet: false,
    formulas: (params, metrics) => [line(`الحجم = ⅓ × ${n(metrics.baseArea)} × ${n(params.height)} = ${n(metrics.volume)} سم³`)],
    build: (params) => buildPyramid(params, 4, true),
  },
  {
    id: 'pyramidFrustum',
    title: 'جذع الهرم',
    params: [
      { key: 'side', label: 'ضلع القاعدة الكبرى', min: 3, max: 12, step: 0.5 },
      { key: 'topSide', label: 'ضلع القاعدة الصغرى', min: 1, max: 8, step: 0.5 },
      { key: 'height', label: 'الارتفاع', min: 2, max: 10, step: 0.5 },
    ],
    defaults: { side: 6, topSide: 3, height: 4 },
    compute: (params) => {
      const baseArea = params.side ** 2
      const topArea = params.topSide ** 2
      return metric({
        baseArea,
        totalArea: baseArea + topArea,
        volume: (params.height / 3) * (baseArea + topArea + Math.sqrt(baseArea * topArea)),
        extra: { topArea },
      })
    },
    steps: steps('جذع الهرم', [
      'جذع الهرم ينتج من قطع هرم بمستوى يوازي القاعدة.',
      'له قاعدتان متوازيتان مختلفتا المساحة.',
      'الحجم = (ع/٣) × (ق١ + ق٢ + √(ق١×ق٢)).',
    ]),
    hasNet: false,
    formulas: (params, metrics) => [
      line(`الحجم = (${n(params.height)}/٣) × (${n(metrics.baseArea)} + ${n(metrics.extra?.topArea ?? 0)} + √…) = ${n(metrics.volume)} سم³`),
    ],
    build: (params) => buildFrustumPyramid(params),
  },
  curved('cylinder', 'الأسطوانة الدائرية القائمة', false),
  {
    id: 'hollowCylinder',
    title: 'الأسطوانة المجوفة',
    params: [
      { key: 'radius', label: 'نصف القطر الخارجي', min: 2, max: 8, step: 0.5 },
      { key: 'innerRadius', label: 'نصف القطر الداخلي', min: 0.5, max: 6, step: 0.5 },
      { key: 'height', label: 'الارتفاع', min: 2, max: 12, step: 0.5 },
    ],
    defaults: { radius: 4, innerRadius: 2, height: 6 },
    compute: (params) =>
      metric({
        baseArea: PI * (params.radius ** 2 - params.innerRadius ** 2),
        lateralArea: 2 * PI * (params.radius + params.innerRadius) * params.height,
        totalArea: 2 * PI * (params.radius + params.innerRadius) * params.height + 2 * PI * (params.radius ** 2 - params.innerRadius ** 2),
        volume: PI * params.height * (params.radius ** 2 - params.innerRadius ** 2),
      }),
    steps: steps('الأسطوانة المجوفة', [
      'لها سطحان أسطوانيان: خارجي وداخلي.',
      'نصف القطر الخارجي أكبر من الداخلي.',
      'الحجم = π × ع × (نق² − نق′²).',
    ]),
    hasNet: false,
    formulas: (params, metrics) => [line(`الحجم = π × ${n(params.height)} × (${n(params.radius)}² − ${n(params.innerRadius)}²) = ${n(metrics.volume)} سم³`)],
    build: (params) => buildCylinderLike(params, true),
  },
  curved('cone', 'المخروط الدائري القائم', true),
  {
    id: 'coneFrustum',
    title: 'جذع المخروط',
    params: [
      { key: 'radius', label: 'نصف قطر القاعدة الكبرى', min: 2, max: 8, step: 0.5 },
      { key: 'topRadius', label: 'نصف قطر القاعدة الصغرى', min: 0.5, max: 6, step: 0.5 },
      { key: 'height', label: 'الارتفاع', min: 2, max: 10, step: 0.5 },
    ],
    defaults: { radius: 4, topRadius: 2, height: 5 },
    compute: (params) => {
      const slant = Math.hypot(params.height, params.radius - params.topRadius)
      return metric({
        slant,
        baseArea: PI * params.radius ** 2,
        lateralArea: PI * (params.radius + params.topRadius) * slant,
        totalArea: PI * (params.radius + params.topRadius) * slant + PI * (params.radius ** 2 + params.topRadius ** 2),
        volume: (PI * params.height * (params.radius ** 2 + params.radius * params.topRadius + params.topRadius ** 2)) / 3,
      })
    },
    steps: steps('جذع المخروط', [
      'ينتج جذع المخروط من قطع مخروط بمستوى يوازي القاعدة.',
      'له قاعدتان دائريتان مختلفتا نصف القطر.',
      'الحجم = (π ع / ٣) × (نق² + نق×نق′ + نق′²).',
    ]),
    hasNet: false,
    formulas: (_params, metrics) => [line(`الحجم = ${n(metrics.volume)} سم³ والراسم = ${n(metrics.slant)} سم`)],
    build: (params) => buildConeLike(params, true),
  },
  sphereShape('sphere', 'الكرة', false),
  sphereShape('hemisphere', 'نصف الكرة', true),
  platonic('octahedron', 'ثماني الأوجه', 8, (size) => (Math.sqrt(2) / 3) * size ** 3, (size) => 2 * Math.sqrt(3) * size ** 2),
  platonic('dodecahedron', 'اثنا عشري الأوجه', 12, (size) => ((15 + 7 * Math.sqrt(5)) / 4) * size ** 3, (size) => 3 * Math.sqrt(25 + 10 * Math.sqrt(5)) * size ** 2),
  platonic('icosahedron', 'عشروني الأوجه', 20, (size) => ((5 * (3 + Math.sqrt(5))) / 12) * size ** 3, (size) => 5 * Math.sqrt(3) * size ** 2),
  {
    id: 'coneOnCylinder',
    title: 'مخروط فوق أسطوانة',
    params: [
      { key: 'radius', label: 'نصف القطر', min: 2, max: 7, step: 0.5 },
      { key: 'height', label: 'ارتفاع الأسطوانة', min: 2, max: 10, step: 0.5 },
      { key: 'extra', label: 'ارتفاع المخروط', min: 2, max: 8, step: 0.5 },
    ],
    defaults: { radius: 3, height: 5, extra: 4 },
    compute: (params) =>
      metric({
        volume: PI * params.radius ** 2 * params.height + (PI * params.radius ** 2 * params.extra) / 3,
        baseArea: PI * params.radius ** 2,
      }),
    steps: steps('المجسم المركب', [
      'هذا مجسم مركب من أسطوانة ومخروط يشتركان في قاعدة دائرية.',
      'نصف القطر واحد للمجسمين.',
      'الحجم الكلي = حجم الأسطوانة + حجم المخروط.',
    ]),
    hasNet: false,
    formulas: (_params, metrics) => [line(`الحجم الكلي = ${n(metrics.volume)} سم³`)],
    build: (params) => buildComposite(params, 'coneOnCylinder'),
  },
  {
    id: 'hemisphereOnCylinder',
    title: 'نصف كرة فوق أسطوانة',
    params: [
      { key: 'radius', label: 'نصف القطر', min: 2, max: 7, step: 0.5 },
      { key: 'height', label: 'ارتفاع الأسطوانة', min: 2, max: 10, step: 0.5 },
    ],
    defaults: { radius: 3, height: 5 },
    compute: (params) =>
      metric({
        volume: PI * params.radius ** 2 * params.height + (2 / 3) * PI * params.radius ** 3,
        baseArea: PI * params.radius ** 2,
      }),
    steps: steps('المجسم المركب', [
      'نصف الكرة يرتكز على قاعدة الأسطوانة العليا.',
      'نصف قطر نصف الكرة يساوي نصف قطر الأسطوانة.',
      'الحجم الكلي = حجم الأسطوانة + حجم نصف الكرة.',
    ]),
    hasNet: false,
    formulas: (_params, metrics) => [line(`الحجم الكلي = ${n(metrics.volume)} سم³`)],
    build: (params) => buildComposite(params, 'hemisphereOnCylinder'),
  },
  revolution('revolutionRectangle', 'دوران مستطيل', 'rectangle'),
  revolution('revolutionTriangle', 'دوران مثلث قائم', 'triangle'),
  revolution('revolutionSemicircle', 'دوران نصف دائرة', 'semicircle'),
  lines('parallelLines', 'مستقيمان متوازيان', 'parallel', 'المستقيمان المتوازيان في مستوى واحد ولا يلتقيان.'),
  lines('intersectingLines', 'مستقيمان متقاطعان', 'intersecting', 'المستقيمان المتقاطعان يلتقيان في نقطة واحدة.'),
  lines('skewLines', 'المستقيمان المتخالفان', 'skew', 'المستقيمان المتخالفان ليسا في مستوى واحد ولا يتقاطعان ولا يتوازيان.'),
  lines('perpendicularLines', 'مستقيمان متعامدان', 'perpendicular', 'المستقيمان المتعامدان يتقاطعان وتكون الزاوية بينهما قائمة.'),
  planes('parallelPlanes', 'مستويان متوازيان', 'parallel', 'المستويان المتوازيان لا يلتقيان.'),
  planes('intersectingPlanes', 'مستويان متقاطعان', 'intersecting', 'المستويان المتقاطعان يلتقيان في مستقيم.'),
  {
    id: 'dihedral',
    title: 'الزاوية الزوجية',
    params: [{ key: 'angle', label: 'قياس الزاوية', min: 20, max: 160, step: 5 }],
    defaults: { angle: 60 },
    compute: (params) => metric({ extra: { angle: params.angle } }),
    steps: steps('الزاوية الزوجية', [
      'الزاوية الزوجية هي الزاوية بين مستويين متقاطعين.',
      'حرف التقاطع هو مستقيم مشترك بين المستويين.',
      'يمكن تغيير قياس الزاوية بالمقبض أو الشريط.',
    ]),
    hasNet: false,
    formulas: (params) => [line(`قياس الزاوية الزوجية = ${n(params.angle)}°`)],
    build: (params) => buildPlanes('dihedral', params.angle),
  },
]

function prismShape(id: string, title: string, sides: number): CatalogShape[] {
  return [
    {
      id,
      title,
      params: [
        { key: 'side', label: 'ضلع القاعدة', min: 2, max: 10, step: 0.5 },
        { key: 'height', label: 'الارتفاع', min: 2, max: 12, step: 0.5 },
      ],
      defaults: { side: 4, height: 6 },
      compute: (params) => {
        const baseArea = polygonArea(sides, params.side)
        const lateralArea = sides * params.side * params.height
        return metric({ baseArea, lateralArea, totalArea: lateralArea + 2 * baseArea, volume: baseArea * params.height })
      },
      steps: steps(title, [
        `${title} قاعدتاه مضلعان منتظمان متوازيان، وأوجهه الجانبية مستطيلات.`,
        'الارتفاع هو العمود بين القاعدتين.',
        'الحجم = مساحة القاعدة × الارتفاع.',
      ]),
      hasNet: true,
      formulas: (params, metrics) => [
        line(`مساحة القاعدة = ${n(metrics.baseArea)} سم²`),
        line(`المساحة الجانبية = ${n(metrics.lateralArea)} سم²`),
        line(`الحجم = ${n(metrics.baseArea)} × ${n(params.height)} = ${n(metrics.volume)} سم³`),
      ],
      build: (params) => buildPrism(params, sides),
    },
  ]
}

function pyramidShape(id: string, title: string, sides: number): CatalogShape[] {
  return [
    {
      id,
      title,
      params: [
        { key: 'side', label: 'ضلع القاعدة', min: 2, max: 10, step: 0.5 },
        { key: 'height', label: 'الارتفاع', min: 2, max: 12, step: 0.5 },
      ],
      defaults: { side: 5, height: 6 },
      compute: (params) => {
        const baseArea = polygonArea(sides, params.side)
        return metric({ baseArea, volume: (baseArea * params.height) / 3, totalArea: baseArea })
      },
      steps: steps(title, [
        `${title} قاعدته مضلع منتظم، وأوجهه الجانبية مثلثات تلتقي في رأس واحد.`,
        'الارتفاع ينزل من الرأس إلى مركز القاعدة.',
        'الحجم = ⅓ × مساحة القاعدة × الارتفاع.',
      ]),
      hasNet: true,
      formulas: (params, metrics) => [
        line(`مساحة القاعدة = ${n(metrics.baseArea)} سم²`),
        line(`الحجم = ⅓ × ${n(metrics.baseArea)} × ${n(params.height)} = ${n(metrics.volume)} سم³`),
      ],
      build: (params) => buildPyramid(params, sides),
    },
  ]
}

function curved(id: string, title: string, cone: boolean): CatalogShape {
  return {
    id,
    title,
    params: [
      { key: 'radius', label: 'نصف القطر', min: 1.5, max: 8, step: 0.5 },
      { key: 'height', label: 'الارتفاع', min: 2, max: 12, step: 0.5 },
    ],
    defaults: { radius: 3, height: 6 },
    compute: (params) => {
      const slant = Math.hypot(params.radius, params.height)
      const baseArea = PI * params.radius ** 2
      const lateralArea = cone ? PI * params.radius * slant : 2 * PI * params.radius * params.height
      return metric({
        slant,
        baseArea,
        lateralArea,
        totalArea: cone ? lateralArea + baseArea : lateralArea + 2 * baseArea,
        volume: cone ? (baseArea * params.height) / 3 : baseArea * params.height,
      })
    },
    steps: steps(title, [
      cone ? 'المخروط قاعدته دائرة ورأسه نقطة.' : 'الأسطوانة لها قاعدتان دائريتان متوازيتان.',
      'نصف القطر والارتفاع يحددان المجسم، والراسم يظهر في المخروط.',
      cone ? 'الحجم = ⅓ π نق² ع.' : 'الحجم = π نق² ع.',
    ]),
    hasNet: true,
    formulas: (params, metrics) => [
      line(`مساحة القاعدة = π × ${n(params.radius)}² = ${n(metrics.baseArea)} سم²`),
      line(`المساحة الجانبية = ${n(metrics.lateralArea)} سم²`),
      line(`الحجم = ${n(metrics.volume)} سم³`),
    ],
    build: (params) => (cone ? buildConeLike(params) : buildCylinderLike(params)),
  }
}

function sphereShape(id: string, title: string, hemisphere: boolean): CatalogShape {
  return {
    id,
    title,
    params: [{ key: 'radius', label: 'نصف القطر', min: 1.5, max: 8, step: 0.5 }],
    defaults: { radius: 4 },
    compute: (params) =>
      metric({
        totalArea: hemisphere ? 3 * PI * params.radius ** 2 : 4 * PI * params.radius ** 2,
        volume: hemisphere ? (2 / 3) * PI * params.radius ** 3 : (4 / 3) * PI * params.radius ** 3,
        extra: { diameter: params.radius * 2 },
      }),
    steps: steps(title, [
      hemisphere ? 'نصف الكرة نصف مجسم كروي وقاعدته دائرة.' : 'الكرة سطح كل نقاطه على بعد ثابت من المركز.',
      'نصف القطر يصل من المركز إلى السطح، والقطر ضعف نصف القطر.',
      hemisphere ? 'الحجم = ⅔ π نق³.' : 'الحجم = ٤/٣ π نق³.',
    ]),
    hasNet: false,
    formulas: (_params, metrics) => [
      line(`القطر = ${n(metrics.extra?.diameter ?? 0)} سم`),
      line(`المساحة = ${n(metrics.totalArea)} سم²`),
      line(`الحجم = ${n(metrics.volume)} سم³`),
    ],
    build: (params) => buildSphereLike(params, hemisphere),
  }
}

function platonic(
  id: 'octahedron' | 'dodecahedron' | 'icosahedron',
  title: string,
  faces: number,
  volume: (size: number) => number,
  area: (size: number) => number,
): CatalogShape {
  return {
    id,
    title,
    params: [{ key: 'size', label: 'طول الحرف', min: 2, max: 8, step: 0.5 }],
    defaults: { size: 3 },
    compute: (params) => metric({ totalArea: area(params.size), volume: volume(params.size) }),
    steps: steps(title, [
      `${title} مجسم أفلاطوني له ${faces} وجهاً منتظماً.`,
      'كل الأحرف متساوية وكل الأوجه متطابقة.',
      'المساحة والحجم يعتمدان على طول الحرف.',
    ]),
    hasNet: false,
    formulas: (params, metrics) => [
      line(`المساحة الكلية = ${n(metrics.totalArea)} سم²`),
      line(`الحجم = ${n(metrics.volume)} سم³ للحرف ${n(params.size)}`),
    ],
    build: (params) => buildPlatonic(id, params.size),
  }
}

function revolution(id: string, title: string, kind: 'rectangle' | 'triangle' | 'semicircle'): CatalogShape {
  return {
    id,
    title,
    params:
      kind === 'semicircle'
        ? [{ key: 'radius', label: 'نصف القطر', min: 1.5, max: 8, step: 0.5 }]
        : [
            { key: 'radius', label: kind === 'rectangle' ? 'عرض المستطيل' : 'قاعدة المثلث', min: 1.5, max: 8, step: 0.5 },
            { key: 'height', label: 'الارتفاع', min: 2, max: 12, step: 0.5 },
          ],
    defaults: kind === 'semicircle' ? { radius: 4 } : { radius: 3, height: 6 },
    compute: (params) => {
      if (kind === 'rectangle') {
        return metric({ volume: PI * params.radius ** 2 * params.height, baseArea: PI * params.radius ** 2 })
      }
      if (kind === 'triangle') {
        return metric({ volume: (PI * params.radius ** 2 * params.height) / 3, baseArea: PI * params.radius ** 2 })
      }
      return metric({ volume: (4 / 3) * PI * params.radius ** 3 })
    },
    steps: steps(title, [
      'المجسم الدوراني ينتج من دوران شكل مستو حول محور.',
      kind === 'rectangle' ? 'دوران المستطيل يعطي أسطوانة.' : kind === 'triangle' ? 'دوران المثلث القائم يعطي مخروطاً.' : 'دوران نصف الدائرة يعطي كرة.',
      'الحجم يتبع قانون المجسم الناتج.',
    ]),
    hasNet: false,
    formulas: (_params, metrics) => [line(`حجم المجسم الناتج = ${n(metrics.volume)} سم³`)],
    build: (params) => buildRevolution(params, kind),
  }
}

function lines(
  id: string,
  title: string,
  kind: 'parallel' | 'intersecting' | 'skew' | 'perpendicular',
  caption: string,
): CatalogShape {
  return {
    id,
    title,
    params: [],
    defaults: {},
    compute: () => metric({}),
    steps: steps(title, [caption, 'حرّك المشهد لترى وضع المستقيمين من أكثر من زاوية.', 'العلاقة بين المستقيمين لا تعتمد على الطول الظاهر.']),
    hasNet: false,
    formulas: () => [line(caption)],
    build: () => buildLines(kind),
  }
}

function planes(
  id: string,
  title: string,
  kind: 'parallel' | 'intersecting',
  caption: string,
): CatalogShape {
  return {
    id,
    title,
    params: [],
    defaults: {},
    compute: () => metric({}),
    steps: steps(title, [caption, 'المستوى يمتد بلا حدود، ونعرض جزءاً منه للتوضيح.', caption]),
    hasNet: false,
    formulas: () => [line(caption)],
    build: () => buildPlanes(kind),
  }
}

export const catalogMap = Object.fromEntries(catalog.map((shape) => [shape.id, shape]))
export const shapeIds = catalog.map((shape) => shape.id)
