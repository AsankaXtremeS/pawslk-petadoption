import { FaPhoneAlt as Phone, FaEnvelope as Envelope, FaMapMarkerAlt as MapMarker, FaPaw as PawPrint } from 'react-icons/fa';
import { Link } from '@/components/LocalizedLink';
import { CONTACT } from '@/lib/constants';
import { usePageMeta } from '@/hooks/usePageMeta';
import { PAGE_META } from '@/lib/seo';

export default function ContactUs() {
  usePageMeta(PAGE_META['/contact']);
  const contactInfo = [
    {
      icon: <Phone className="text-xl" />,
      label: 'Phone Number',
      value: CONTACT.phone,
      href: `tel:${CONTACT.phone}`,
      color: 'bg-emerald-500/10 text-emerald-500',
    },
    {
      icon: <Envelope className="text-xl" />,
      label: 'Email Address',
      value: CONTACT.email,
      href: `mailto:${CONTACT.email}`,
      color: 'bg-blue-500/10 text-blue-500',
    },
    {
      icon: <MapMarker className="text-xl" />,
      label: 'Our Location',
      value: CONTACT.location,
      href: '#',
      color: 'bg-orange-500/10 text-orange-500',
    },
  ];

  return (
    <div className="min-h-screen bg-background pt-20 pb-12 px-4">
      <div className="container max-w-5xl mx-auto space-y-10">

        {/* Structured Data: ContactPage + LocalBusiness */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "ContactPage",
              "name": "Contact PawConnect",
              "description": "Get in touch with PawConnect — Sri Lanka's pet adoption and stray rescue platform. Reach us at pawconnect.lk.",
              "url": "https://pawconnect.lk/contact",
              "mainEntity": {
                "@type": "Organization",
                "name": "PawConnect",
                "alternateName": ["Paw Connect", "PawConnect LK", "pawconnect.lk"],
                "url": "https://pawconnect.lk",
                "email": CONTACT.email,
                "telephone": CONTACT.phoneIntl,
                "address": {
                  "@type": "PostalAddress",
                  "addressLocality": "Galle",
                  "addressRegion": "Southern Province",
                  "addressCountry": "LK"
                },
                "contactPoint": {
                  "@type": "ContactPoint",
                  "telephone": CONTACT.phoneIntl,
                  "contactType": "customer service",
                  "email": CONTACT.email,
                  "areaServed": "LK",
                  "availableLanguage": ["English", "Sinhala", "Tamil"]
                }
              }
            })
          }}
        />

        {/* Breadcrumb Schema */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              "itemListElement": [
                {
                  "@type": "ListItem",
                  "position": 1,
                  "name": "Home",
                  "item": "https://pawconnect.lk/"
                },
                {
                  "@type": "ListItem",
                  "position": 2,
                  "name": "Contact PawConnect",
                  "item": "https://pawconnect.lk/contact"
                }
              ]
            })
          }}
        />
        
        {/* Header - Streamlined */}
        <section className="text-center space-y-3">
          <div
            className="motion-safe:animate-page-in inline-flex items-center gap-2 text-primary text-xs font-bold uppercase tracking-widest"
          >
            <PawPrint className="text-[10px]" />
            <span>Get in Touch</span>
          </div>
          <h1
            className="motion-safe:animate-page-in text-3xl md:text-4xl font-heading font-bold text-foreground"
          >
            Contact <span className="text-primary italic">PawConnect</span>
          </h1>
          <p
            className="motion-safe:animate-page-in text-base text-muted-foreground max-w-lg mx-auto"
          >
            Have questions about a stray animal or the PawConnect pet platform? 
            Reach out directly through the channels below. We're here to help at pawconnect.lk.
          </p>
        </section>

        {/* Contact Grid - Compact */}
        <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {contactInfo.map((info, idx) => (
            <a
              key={idx}
              href={info.href}
              className="motion-safe:animate-page-in group p-6 bg-card border rounded-[1.5rem] shadow-sm hover:shadow-lg hover:-translate-y-[5px] hover:scale-[1.01] transition-all duration-300 flex flex-col items-center text-center space-y-4"
            >
              <div className={`w-12 h-12 ${info.color} rounded-xl flex items-center justify-center transition-transform group-hover:rotate-6`}>
                {info.icon}
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{info.label}</p>
                <p className="text-base font-bold text-foreground group-hover:text-primary transition-colors">{info.value}</p>
              </div>
            </a>
          ))}
        </section>

        {/* Footer info - Condensed */}
        <section className="pt-6">
           <div className="p-6 bg-muted/30 border border-dashed rounded-[1.5rem] text-center max-w-xl mx-auto">
              <p className="text-sm text-muted-foreground leading-relaxed">
                Your feedback helps PawConnect save more lives. 
                Whether you're a rescuer, an adopter, or just someone who loves animals, 
                Paw Connect is here to support you. Visit <Link to="/about" className="text-primary hover:underline font-medium">About PawConnect</Link> to 
                learn more about our mission in Sri Lanka.
              </p>
           </div>
        </section>

      </div>
    </div>
  );
}
