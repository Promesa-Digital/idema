import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { motion, AnimatePresence } from 'framer-motion'
import { FaCheck, FaClock, FaBook, FaCertificate, FaCalendar, FaWhatsapp, FaEnvelope, FaCreditCard, FaShieldAlt, FaShoppingCart, FaUniversity, FaChevronUp } from 'react-icons/fa'
import { useCart } from '../../hooks/useCart'
import { usePublicCatalog } from '@/hooks/usePublicCatalog'
import { useConceptosTarjeta } from '../../hooks/useConceptosTarjeta'
import PagoConTarjeta from '../../components/cart/PagoConTarjeta'

const paymentMethods = [
  { bank: 'BCP', lines: ['Recaudación: 20430', 'Cuenta: 25105155619028', 'CCI: 00225110515561902870'] },
  { bank: 'BCP Móvil', lines: ['Pago de Servicios → Instituto Idema'] },
  { bank: 'Yape / Plin', lines: ['991 317 346'] },
  { bank: 'BBVA', lines: ['001107630200236164'] },
  { bank: 'Interbank', lines: ['Cuenta: 5503004249241', 'CCI: 003550003004249241'] },
]

export default function CursoDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const { programs, isLoading } = usePublicCatalog()
  const curso = programs.find((program) => program.category === 'curso' && program.slug === slug)
  const concepto = useConceptosTarjeta()[slug ?? '']
  const [pagandoConTarjeta, setPagandoConTarjeta] = useState(false)
  const { addItem } = useCart()
  const [showPaymentMethods, setShowPaymentMethods] = useState(false)

  if (!curso && isLoading) {
    return <div className="min-h-screen grid place-items-center text-deep">Cargando curso...</div>
  }

  if (!curso) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-dark to-deep">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
          <h1 className="text-5xl font-bold text-white mb-4">404</h1>
          <p className="text-xl text-white/50 mb-8">Curso no encontrado</p>
          <Link to="/programas-de-estudio?categoria=curso">
            <button className="px-8 py-3 bg-gradient-to-r from-primary to-accent text-white font-bold rounded-full hover:shadow-lg hover:shadow-primary/50 transition-all duration-300 hover:scale-105">
              Ver Cursos
            </button>
          </Link>
        </motion.div>
      </div>
    )
  }

  const priceNumber = curso.price
    ? Number(curso.price.replace(/^\s*S\/\.?\s*/i, '').replace(/[^0-9,.-]/g, '').replace(',', '.')) || 0
    : 0
  const priceCents = priceNumber * 100

  const handlePaymentClick = () => {
    if (concepto) {
      setPagandoConTarjeta(true)
      return
    }
    setShowPaymentMethods(v => !v)
  }

  return (
    <>
      <Helmet>
        <title>{curso.title} - Instituto IDEMA</title>
        <meta name="description" content={curso.description} />
      </Helmet>

      {/* Hero Section */}
      <div className="relative h-96 md:h-[500px] overflow-hidden">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url('${curso.image}')` }} />
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 to-black/40" />
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative h-full flex flex-col justify-end p-6 md:p-12 text-white"
        >
          {curso.convenio && curso.convenio.name !== 'IDEMA' && (
            <div className="flex items-center gap-2 mb-4 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full px-3 py-2 w-fit max-w-full">
              <img src={curso.convenio.logo} alt={curso.convenio.name} className="h-5 w-auto object-contain flex-shrink-0" />
              <span className="text-white/90 text-xs sm:text-sm font-medium truncate">En convenio con {curso.convenio.name}</span>
            </div>
          )}
          <h1 className="text-4xl md:text-5xl font-bold mb-4">{curso.title}</h1>
          <p className="text-lg md:text-xl text-white/70 max-w-2xl">{curso.duration}</p>
        </motion.div>
      </div>

      {/* Breadcrumb */}
      <div className="bg-surface py-4 px-6 md:px-12">
        <div className="max-w-6xl mx-auto flex items-center gap-2 text-sm text-deep/80">
          <Link to="/" className="hover:text-primary">Inicio</Link>
          <span>/</span>
          <Link to="/programas-de-estudio?categoria=curso" className="hover:text-primary">Cursos</Link>
          <span>/</span>
          <span className="text-deep font-semibold">{curso.title}</span>
        </div>
      </div>

      {/* Main Content — 2 column layout */}
      <div className="bg-white py-16 md:py-24">
        <div className="max-w-6xl mx-auto px-6 md:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            {/* Left: Course content */}
            <div className="lg:col-span-2">
              {/* Description */}
              <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} className="mb-16">
                <h2 className="text-3xl font-bold mb-6 gradient-text">Descripción del Curso</h2>
                <p className="text-lg text-deep leading-relaxed">{curso.description}</p>
              </motion.div>

              {/* Features / Contenidos */}
              {curso.features && curso.features.length > 0 && (
                <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} className="mb-16">
                  <h2 className="text-3xl font-bold mb-8 gradient-text">Contenidos del Curso</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {curso.features.map((feature, index) => (
                      <motion.div key={index} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}
                        transition={{ duration: 0.5, delay: index * 0.1 }}
                        className="flex items-start gap-4 p-4 rounded-lg bg-surface hover:bg-surface transition-colors">
                        <FaCheck className="text-primary text-xl mt-1 flex-shrink-0" />
                        <p className="text-deep">{feature}</p>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Info Cards */}
              <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }} className="mb-16">
                <h2 className="text-3xl font-bold mb-8 gradient-text">Información del Curso</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <motion.div whileHover={{ translateY: -10 }} className="bg-gradient-to-br from-primary/10 to-accent/10 p-6 rounded-xl border border-primary/30">
                    <FaClock className="text-primary text-3xl mb-4" />
                    <h3 className="font-bold text-deep mb-2">Duración</h3>
                    <p className="text-deep">{curso.duration}</p>
                  </motion.div>
                  <motion.div whileHover={{ translateY: -10 }} className="bg-gradient-to-br from-primary/10 to-accent/10 p-6 rounded-xl border border-primary/20">
                    <FaBook className="text-accent text-3xl mb-4" />
                    <h3 className="font-bold text-deep mb-2">Modalidad</h3>
                    <p className="text-deep">{curso.modality}</p>
                  </motion.div>
                  <motion.div whileHover={{ translateY: -10 }} className="bg-gradient-to-br from-accent/10 to-cta/10 p-6 rounded-xl border border-accent/20">
                    <FaCertificate className="text-accent text-3xl mb-4" />
                    <h3 className="font-bold text-deep mb-2">Certificación</h3>
                    {curso.certification ? (
                      <ul className="text-deep text-sm space-y-1">
                        {curso.certification.map((cert, i) => (
                          <li key={i} className="flex items-start gap-1">
                            <FaCheck className="text-accent text-xs mt-1 flex-shrink-0" />
                            {cert}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-deep">Certificado oficial</p>
                    )}
                  </motion.div>
                  <motion.div whileHover={{ translateY: -10 }} className="bg-gradient-to-br from-cta/10 to-cta/10 p-6 rounded-xl border border-cta/20">
                    <FaCalendar className="text-cta text-3xl mb-4" />
                    <h3 className="font-bold text-deep mb-2">Requisitos</h3>
                    {curso.requirements ? (
                      <ul className="text-deep text-sm space-y-1">
                        {curso.requirements.map((req, i) => (
                          <li key={i} className="flex items-start gap-1">
                            <FaCheck className="text-cta text-xs mt-1 flex-shrink-0" />
                            {req}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-deep">Flexibles y accesibles</p>
                    )}
                  </motion.div>
                </div>
              </motion.div>
            </div>

            {/* Right: Payment sidebar */}
            <div className="lg:col-span-1">
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: 0.3 }} className="sticky top-28">
                <div className="bg-white rounded-2xl shadow-xl border border-deep/10 overflow-hidden">
                  {/* Price header */}
                  <div className="bg-gradient-to-r from-dark to-deep p-6 text-center">
                    {curso.matricula ? (
                      <>
                        <p className="text-primary text-sm font-semibold uppercase tracking-wider mb-2">Inversión</p>
                        <div className="flex justify-center gap-6 text-white">
                          <div>
                            <p className="text-xs text-white/60 mb-1">Matrícula</p>
                            <p className="text-2xl font-bold">{curso.matricula}</p>
                          </div>
                          <div className="w-px bg-white/20" />
                          <div>
                            <p className="text-xs text-white/60 mb-1">Pensión</p>
                            <p className="text-2xl font-bold">
                              {curso.priceOriginal && <span className="mr-2 text-sm font-normal text-deep/45 line-through">{curso.priceOriginal}</span>}
                              {curso.price || 'Consultar'}
                              {curso.discountPercent && <span className="ml-2 text-xs font-bold text-cta">-{curso.discountPercent}%</span>}
                            </p>
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="text-primary text-sm font-semibold uppercase tracking-wider mb-2">Precio del Curso</p>
                        <p className="text-4xl font-bold text-white">
                          {curso.priceOriginal && <span className="mr-2 text-base font-normal text-white/60 line-through">{curso.priceOriginal}</span>}
                          {curso.price || 'Consultar'}
                          {curso.discountPercent && <span className="ml-2 text-sm font-bold text-white">-{curso.discountPercent}%</span>}
                        </p>
                        <p className="text-white/60 text-sm mt-1">Pago único</p>
                      </>
                    )}
                  </div>

                  {/* Payment actions */}
                  <div className="p-6 space-y-4">
                    {priceCents > 0 && (
                      <>
                        <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                          onClick={handlePaymentClick}
                          className="w-full py-4 bg-gradient-to-r from-primary to-accent text-white font-bold rounded-xl flex items-center justify-center gap-3 hover:shadow-lg hover:shadow-primary/30 transition-all duration-300">
                          <FaCreditCard className="text-lg" />
                          {concepto ? 'Pagar con tarjeta o Yape' : 'Medios de Pago'}
                          {!concepto && (
                            <motion.span animate={{ rotate: showPaymentMethods ? 0 : 180 }} transition={{ duration: 0.2 }}>
                              <FaChevronUp className="text-sm" />
                            </motion.span>
                          )}
                        </motion.button>

                        {concepto && (
                          <button type="button" aria-expanded={showPaymentMethods}
                            onClick={() => setShowPaymentMethods(v => !v)}
                            className="w-full text-sm font-semibold text-primary underline">
                            Otros medios de pago
                          </button>
                        )}

                        <AnimatePresence>
                          {showPaymentMethods && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.25 }}
                              className="overflow-hidden"
                            >
                              <div className="bg-surface rounded-xl p-4 space-y-3">
                                {paymentMethods.map((m, i) => (
                                  <div key={i} className="bg-white rounded-lg p-3 border border-deep/10">
                                    <p className="text-xs font-bold text-primary flex items-center gap-1 mb-1">
                                      <FaUniversity className="text-xs" /> {m.bank}
                                    </p>
                                    {m.lines.map((l, j) => (
                                      <p key={j} className="text-xs text-deep/70">{l}</p>
                                    ))}
                                  </div>
                                ))}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </>
                    )}

                    <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                      onClick={() => addItem(curso, priceNumber)}
                      className="w-full py-3 border-2 border-primary/50 text-primary font-bold rounded-xl flex items-center justify-center gap-3 hover:bg-primary/10 transition-all duration-300">
                      <FaShoppingCart className="text-lg" /> Agregar al Carrito
                    </motion.button>

                    <a href={`https://wa.me/51973166018?text=${encodeURIComponent(curso.whatsappMessage || 'Hola, me interesa este curso')}`}
                      target="_blank" rel="noopener noreferrer" className="block">
                      <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                        className="w-full py-4 bg-whatsapp text-white font-bold rounded-xl flex items-center justify-center gap-3 hover:shadow-lg hover:shadow-whatsapp/30 transition-all duration-300">
                        <FaWhatsapp className="text-lg" /> Consultar por WhatsApp
                      </motion.button>
                    </a>

                    <a href="mailto:info@idema.edu.pe?subject=Consulta sobre curso" className="block">
                      <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                        className="w-full py-3 border-2 border-deep/10 text-deep font-semibold rounded-xl flex items-center justify-center gap-3 hover:border-primary/40 hover:text-primary transition-all duration-300">
                        <FaEnvelope className="text-lg" /> Solicitar Información
                      </motion.button>
                    </a>

                    <div className="flex items-center gap-2 text-xs text-deep/50 justify-center pt-2">
                      <FaShieldAlt />
                      <span>Pago seguro con Culqi</span>
                    </div>

                    <div className="border-t border-deep/10 pt-4 mt-4">
                      <p className="text-sm font-bold text-deep mb-3">Este curso incluye:</p>
                      <ul className="space-y-2">
                        {['Acceso a plataforma virtual', 'Material didáctico digital', 'Certificado virtual incluido', 'Certificación ISO 21001', 'Soporte por WhatsApp'].map((item, i) => (
                          <li key={i} className="flex items-center gap-2 text-sm text-deep/80">
                            <FaCheck className="text-primary flex-shrink-0" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
      {pagandoConTarjeta && concepto && (
        <PagoConTarjeta key={concepto.id} concepto={concepto} onClose={() => setPagandoConTarjeta(false)} />
      )}
    </>
  )
}
