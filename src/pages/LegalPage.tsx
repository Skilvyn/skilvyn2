import React, { useState, useMemo } from 'react';
import { ContactLinks } from '../components/ContactLinks';
import { useSearchParams } from 'react-router-dom';
import { Search, ChevronRight, ChevronDown, Copy, Check, ArrowLeft, Shield, BookOpen, FileText, Lock, Users, School, AlertCircle, Clock, Server, ExternalLink, Home, Mail, Phone, MapPin, Building, Award, Eye, Zap, Link as LinkIcon, Menu, X, TrendingUp, User } from 'lucide-react';

// ============================================================
// DATA: All legal documents
// ============================================================

interface PolicySection {
  id: string;
  title: string;
  icon: React.ReactNode;
  content: React.ReactNode; // JSX content
}

const policyData: PolicySection[] = [
  {
    id: 'terms-of-use',
    title: 'Terms of Use',
    icon: <FileText size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          These Terms of Use ("Terms") govern your access to and use of the Skilvyn platform, website, and related services ("Platform") operated by{' '}
          <strong>Heliophania Anamorphe Private Limited</strong> ("Company", "we", "us", "our"). By using the Platform, you agree to these Terms.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">1. Acceptance</h4>
        <p>
          By accessing or using the Platform, you accept and agree to be bound by these Terms. If you do not agree, you may not use the Platform.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">2. Eligibility</h4>
        <p>
          The Platform is intended for schools, authorised educational institutions, students, teachers, and parents/guardians. School and institutional accounts are provisioned by Skilvyn or authorised administrators. Skilvyn TechSphere students and Partner programme members may register their own accounts (see the TechSphere Enrollment Terms and Partner Programme Terms).
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">3. Accounts</h4>
        <p>
          School accounts are provisioned by Skilvyn or authorised school administrators; TechSphere student and partner accounts are self-registered. You must keep your login credentials confidential. You are responsible for all activity under your account.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">4. Prohibited Activities</h4>
        <p>
          You may not: misuse the Platform, attempt unauthorised access, upload harmful content, impersonate others, interfere with services, or use the Platform for unlawful purposes.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">5. Intellectual Property</h4>
        <p>
          All Platform content, software, design, logos, and educational materials are owned or controlled by Skilvyn/Heliophania Anamorphe Private Limited, subject to applicable law and third-party rights. Users receive a limited, non-exclusive, non-transferable right to use the Platform for authorised educational purposes.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">6. Suspension & Termination</h4>
        <p>
          We may suspend or terminate access for violation of these Terms, security concerns, or at the request of an authorised school/institution.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">7. Disclaimers & Liability</h4>
        <p>
          The Platform is provided "as is" without warranties of any kind. We do not guarantee uninterrupted access, error-free content, or specific educational outcomes.
          To the maximum extent permitted by law, we are not liable for indirect, incidental, or consequential damages arising from your use of the Platform.
          Nothing in these Terms excludes liability that cannot be excluded under applicable law.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">8. Governing Law & Jurisdiction</h4>
        <p>
          These Terms are governed by the laws of India. Disputes shall be subject to the exclusive jurisdiction of the courts in Agra, Uttar Pradesh.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">9. Changes to Terms</h4>
        <p>
          We may update these Terms from time to time. Continued use after changes constitutes acceptance. Material changes will be notified as required by law.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">10. Contact</h4>
        <p>
          For legal notices, contact us at <span className="text-[#2563EB]">admin@skilvyn.com</span>.
        </p>
      </div>
    ),
  },
  {
    id: 'privacy-policy',
    title: 'Privacy Policy',
    icon: <Lock size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          This Privacy Policy describes how Skilvyn (operated by Heliophania Anamorphe Private Limited) collects, uses, shares, and protects personal data.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">1. Introduction</h4>
        <p>
          Skilvyn is an education technology platform providing learning management, progress tracking, and school collaboration tools.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">2. Who We Are</h4>
        <p>
          Heliophania Anamorphe Private Limited (CIN: <span className="text-[#2563EB]">U26521UP2025PTC230241</span>) operates the Skilvyn brand. Registered Office: <span className="text-[#2563EB]">34/58/09, Om Vihar, Pani ki Tanki, Kamla Nagar, Taj Nagari, Agra, Agra – 282004, Uttar Pradesh</span>.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">3. Information We Collect</h4>
        <p>
          We may collect:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Student & school data (name, roll number, class, section, academic records, progress, projects).</li>
          <li>Account credentials (provided by authorised administrators).</li>
          <li>Technical data (IP address, device type, browser, usage logs).</li>
          <li>Any other information you choose to provide.</li>
        </ul>
        <h4 className="font-semibold text-[#0A0F1A]">4. How We Use Information</h4>
        <p>
          We use data to:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Provide and improve the Platform.</li>
          <li>Monitor progress and performance.</li>
          <li>Communicate with authorised users.</li>
          <li>Ensure security and prevent misuse.</li>
          <li>Comply with legal obligations.</li>
        </ul>
        <h4 className="font-semibold text-[#0A0F1A]">5. Legal Basis</h4>
        <p>
          Processing is based on:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Performance of a contract with the school/institution.</li>
          <li>Legitimate interests (e.g., platform security, analytics).</li>
          <li>Consent where required.</li>
          <li>Compliance with legal obligations.</li>
        </ul>
        <h4 className="font-semibold text-[#0A0F1A]">6. Student Data & Children</h4>
        <p>
          We treat student data with special care. We do not sell or rent student personal data. We do not use it for targeted advertising or unrelated commercial purposes. Where required by applicable law, we will obtain or facilitate verifiable parental consent before processing children's personal data.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">7. Data Sharing</h4>
        <p>
          We may share data with:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Authorised school administrators.</li>
          <li>Trusted service providers (hosting, analytics, support).</li>
          <li>Law enforcement or regulators as required by law.</li>
        </ul>
        <p>We do not share data with unaffiliated third parties for marketing purposes.</p>
        <h4 className="font-semibold text-[#0A0F1A]">8. Data Security</h4>
        <p>
          We implement reasonable technical and organisational measures, including access controls, authentication, encryption where appropriate, and monitoring. However, no system is 100% secure.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">9. Retention & Deletion</h4>
        <p>
          We retain personal data only for as long as reasonably necessary for the purposes for which it was collected, to provide services, comply with legal obligations, resolve disputes, and protect legitimate interests, subject to applicable law.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">10. User Rights</h4>
        <p>
          Subject to applicable law, you may have rights to access, correct, delete, restrict processing, or withdraw consent. Requests can be made to <span className="text-[#2563EB]">admin@skilvyn.com</span>.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">11. Cookies & Tracking</h4>
        <p>
          We use essential cookies for platform functionality. We may also use analytics cookies to understand usage. You can manage cookie preferences through your browser settings. We do not use third-party tracking for advertising purposes.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">12. Grievance Redressal</h4>
        <p>
          For privacy grievances, contact our Grievance Officer at <span className="text-[#2563EB]">admin@skilvyn.com</span>.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">13. Changes & Contact</h4>
        <p>
          This policy may be updated. The latest version will be posted. For privacy questions, email <span className="text-[#2563EB]">admin@skilvyn.com</span>.
        </p>
      </div>
    ),
  },
  {
    id: 'data-privacy',
    title: 'Data Privacy Notice (TechSphere & Partners)',
    icon: <Lock size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          This notice explains how Skilvyn (Heliophania Anamorphe Private Limited) handles personal data of{' '}
          <strong>Skilvyn TechSphere students</strong>, their parents/guardians, and{' '}
          <strong>Partner (affiliate) programme members</strong>, in line with the Digital Personal Data Protection Act, 2023 and other applicable Indian law.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">1. Data we collect</h4>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Students:</strong> name, email address, phone/WhatsApp number, category (school student, college student, working professional or entrepreneur), institute/organisation name, parent/guardian relation, name and mobile number, Google account (Gmail) used for live classes, profile photo, learning progress, doubts submitted, and order/payment references. If you choose Continue with Google, we receive the name, email and profile photo from that Google account.</li>
          <li><strong>Partners:</strong> name, email address, phone number, UPI ID and/or bank account holder name, account number and IFSC, referral activity, commission, wallet and withdrawal history.</li>
          <li><strong>Technical data:</strong> IP address, device and browser information, and security logs.</li>
        </ul>
        <h4 className="font-semibold text-[#0A0F1A]">2. Why we use it</h4>
        <ul className="list-disc pl-5 space-y-1">
          <li>To create your account from the details you provide and deliver the course.</li>
          <li>To give access to live classes, recordings and study material.</li>
          <li>To contact a parent/guardian about enrolment, safety or important course matters.</li>
          <li>To process payments, calculate commissions and pay out partner withdrawals.</li>
          <li>To prevent fraud, self-referral and misuse, and to meet legal and tax obligations.</li>
        </ul>
        <h4 className="font-semibold text-[#0A0F1A]">3. Children and parent/guardian details</h4>
        <p>
          If the student is under 18, the parent/guardian details given at sign-up are collected so that Skilvyn can reach the guardian. By registering, the student (and where applicable the parent/guardian) confirms that the guardian is aware of and consents to the enrolment and to this processing. We do not use children&apos;s data for advertising or sell it.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">4. Payment and bank details</h4>
        <p>
          Student card/UPI/net-banking details are handled directly by our payment gateway (Cashfree) and are never stored by Skilvyn. Partner UPI/bank details are saved only so you can withdraw your wallet balance; they are visible only to you, to authorised Skilvyn personnel, and to our payout provider (Cashfree Payouts) when a transfer is made.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">5. Who we share data with</h4>
        <p>
          Only service providers needed to run the service — database and authentication hosting (Supabase), payments and payouts (Cashfree), email delivery (SMTP email provider) and Google Calendar/Meet for live classes — and authorities where the law requires. We never sell personal data.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">6. Emails you will receive</h4>
        <p>
          The enrolment confirmation is sent automatically. Changing your account email or live-class Gmail sends a verification code. Other messages, such as class links, batch details and course updates, are sent manually by the Skilvyn team.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">7. Retention</h4>
        <p>
          We keep account data while your account is active. Payment, commission and payout records are retained for as long as tax, accounting and other laws require, even if the account is closed.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">8. Your rights</h4>
        <p>
          You may request access to, correction of, or erasure of your data, withdraw consent, or raise a grievance by writing to <span className="text-[#2563EB]">admin@skilvyn.com</span>. Erasure does not apply to records we must legally retain.
        </p>
      </div>
    ),
  },
  {
    id: 'refund-policy',
    title: 'No Refund Policy',
    icon: <AlertCircle size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900">
          <strong>All payments are final. There is no refund at any point.</strong>
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">1. No refunds</h4>
        <p>
          The fee paid for Skilvyn TechSphere (Tech for Everyone) is non-refundable at every stage — before the batch starts, after it starts, and after completion — whether or not you attend classes, open the materials or finish the course. This applies to change of mind, schedule or availability issues, device or internet problems, dissatisfaction with the content, partial use, or any other reason.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">2. No credit or transfer</h4>
        <p>
          The fee cannot be converted into credit, carried to another batch, or transferred to another person.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">3. Review before you pay</h4>
        <p>
          Please read the curriculum, schedule and these policies before paying. Completing payment means you have read and accepted this No Refund Policy.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">4. Payment errors</h4>
        <p>
          If the same payment is debited twice by mistake, or money is debited but your enrolment is not activated, this is a payment error and not a refund of the course fee. Write to <span className="text-[#2563EB]">admin@skilvyn.com</span> with your payment ID and we will verify it and correct the erroneous debit.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">5. Partners</h4>
        <p>
          Because enrolments are not refundable, partner commission is not reversed for refunds. Commission can only be reversed for a bank chargeback, payment reversal or confirmed fraud.
        </p>
        <p>
          Nothing in this policy limits any right that cannot be excluded under applicable law.
        </p>
      </div>
    ),
  },
  {
    id: 'techsphere-terms',
    title: 'TechSphere Enrollment Terms',
    icon: <BookOpen size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>These terms apply to students who register for Skilvyn TechSphere.</p>
        <h4 className="font-semibold text-[#0A0F1A]">1. Registration</h4>
        <p>
          You can create your own student account. You must provide accurate details and a parent/guardian name and mobile number. Changing your account email or live-class Gmail requires a verification code.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">2. Enrollment and fee</h4>
        <p>
          Enrolment becomes active only after your payment is confirmed by our payment gateway. The fee is shown inclusive of GST at checkout and is <strong>non-refundable</strong> (see the No Refund Policy).
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">3. Personal access</h4>
        <p>
          Your enrolment, live-class access and enrolment pass are personal and non-transferable. Live classes are open only to the Gmail address verified on your profile. Do not share your login, class links or recordings.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">4. Content</h4>
        <p>
          All lectures, recordings, PDFs and materials are owned by Skilvyn. You may use them only for your own learning. Copying, recording, re-sharing or reselling is prohibited.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">5. Schedule and changes</h4>
        <p>
          Class timings, batches and content may be updated. Class links and batch details are shared by the Skilvyn team and are also available in your portal.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">6. Suspension</h4>
        <p>
          We may suspend access for misuse, sharing of credentials or content, abusive behaviour or fraudulent payment, without refund.
        </p>
      </div>
    ),
  },
  {
    id: 'affiliate-terms',
    title: 'Partner (Affiliate) Programme Terms',
    icon: <TrendingUp size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          These terms apply to anyone who joins the Skilvyn TechSphere Partner Programme to refer students.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">1. Joining</h4>
        <p>
          You can register as a partner with your email and accurate details. You will receive a personal promo code and referral link.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">2. Commission: ₹150 per paid enrolment</h4>
        <p>
          You earn a flat <strong>₹150</strong> for each new student who <strong>completes payment</strong> for TechSphere with <strong>your promo code applied</strong> (typing the code or arriving through your referral link, which fills the code at checkout). Sign-ups, clicks, visits or unpaid registrations earn nothing. A payment made without your promo code earns nothing and the code cannot be added afterwards. One enrolment earns one commission.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">3. Skilvyn Wallet</h4>
        <p>
          Commission is added to your Skilvyn Wallet only after the student&apos;s payment is confirmed server-side by the payment gateway. It is never added on registration alone.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">4. Withdrawals and saved payout details</h4>
        <p>
          You can withdraw any amount up to your wallet balance at any time. To do so you must first save your UPI ID or bank account details (account holder name, account number and IFSC). Your details stay saved on your account until you change them. You are responsible for their accuracy; Skilvyn is not liable for a transfer sent to details you provided incorrectly. Withdrawals are paid through Cashfree Payouts and may be subject to bank timelines.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">5. Not allowed</h4>
        <ul className="list-disc pl-5 space-y-1">
          <li>Referring yourself or using your own code for your own enrolment.</li>
          <li>False or misleading claims (for example guaranteed jobs or income), spam, or impersonating Skilvyn.</li>
          <li>Fake sign-ups, fraudulent payments or any attempt to manipulate commissions or the wallet.</li>
        </ul>
        <h4 className="font-semibold text-[#0A0F1A]">6. Reversals</h4>
        <p>
          Enrolments are non-refundable (see the No Refund Policy). Commission is reversed only for a bank chargeback, payment reversal or confirmed fraud, and the amount may be deducted from your wallet.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">7. Taxes</h4>
        <p>
          You are responsible for taxes on your earnings. Skilvyn may deduct tax at source or request PAN/KYC details where the law requires.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">8. Suspension and changes</h4>
        <p>
          We may suspend a partner account and withhold commission obtained through a breach of these terms. We may update the programme terms; continued use means acceptance. See the Data Privacy Notice for how your data and payout details are handled.
        </p>
      </div>
    ),
  },
  {
    id: 'student-privacy-notice',
    title: 'Student & Parent Privacy Notice',
    icon: <Users size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          This notice is specifically for students, parents, and guardians regarding how Skilvyn handles children's personal data.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">1. Purpose</h4>
        <p>
          Skilvyn is used by schools to manage educational activities, progress tracking, and learning resources. Student data is processed only for legitimate educational purposes.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">2. Data Collected</h4>
        <p>
          For students, we may collect: name, roll number, class, section, academic records, progress data, project submissions, and activity logs.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">3. How Data Is Provided</h4>
        <p>
          Student data is typically provided by the school/institution, which has a lawful basis for sharing it. In some cases, students may enter data directly under the school's supervision.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">4. Parental Consent</h4>
        <p>
          Where required by applicable law, Skilvyn will obtain or facilitate verifiable parental consent before processing children's personal data. Schools are responsible for obtaining necessary consents where they act as data fiduciaries or controllers.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">5. Use & Sharing</h4>
        <p>
          Student data is used to provide educational services, track progress, and communicate with authorised school personnel. It is not sold, rented, or used for unrelated commercial purposes.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">6. Security & Access</h4>
        <p>
          Access to student data is limited to authorised personnel. We implement safeguards to protect against unauthorised access.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">7. Rights & Contact</h4>
        <p>
          Parents and students may contact the school or Skilvyn to review, correct, or request deletion of personal data, subject to applicable law. Contact: <span className="text-[#2563EB]">admin@skilvyn.com</span>.
        </p>
      </div>
    ),
  },
  {
    id: 'school-terms',
    title: 'School / Institutional Terms',
    icon: <School size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          These terms apply to schools and educational institutions using Skilvyn.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">1. Institutional Accounts</h4>
        <p>
          Schools receive institutional accounts. Authorised school administrators may manage student access, view progress, and assign resources.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">2. Data Responsibility</h4>
        <p>
          Schools are responsible for ensuring they have the authority to provide student information. They must provide accurate data and maintain confidentiality. Schools must promptly notify Skilvyn of any unauthorised access or misuse.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">3. Usage & Conduct</h4>
        <p>
          Schools agree to use the Platform for educational purposes only and to comply with all applicable laws. They shall not misuse the Platform or attempt to circumvent security.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">4. Liability & Indemnification</h4>
        <p>
          Schools shall indemnify Skilvyn against claims arising from their use of the Platform, to the extent permitted by law.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">5. Termination</h4>
        <p>
          Access may be terminated by Skilvyn for violation of these terms, or by school request.
        </p>
      </div>
    ),
  },
  {
    id: 'acceptable-use',
    title: 'Acceptable Use Policy',
    icon: <Shield size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          This policy outlines what is acceptable behaviour on the Skilvyn Platform.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">1. General Use</h4>
        <p>
          The Platform is for authorised educational use only. Users must respect others' privacy and intellectual property.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">2. Prohibited Activities</h4>
        <ul className="list-disc pl-5 space-y-1">
          <li>Sharing login credentials.</li>
          <li>Impersonating others.</li>
          <li>Attempting unauthorised access.</li>
          <li>Uploading harmful, illegal, or offensive content.</li>
          <li>Interfering with platform operations.</li>
          <li>Scraping or data mining.</li>
        </ul>
        <h4 className="font-semibold text-[#0A0F1A]">3. Consequences</h4>
        <p>
          Violations may lead to suspension or termination of access, and referral to law enforcement if appropriate.
        </p>
      </div>
    ),
  },
  {
    id: 'intellectual-property',
    title: 'Intellectual Property Policy',
    icon: <Award size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          This policy describes ownership and use of intellectual property on Skilvyn.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">1. Ownership</h4>
        <p>
          All platform code, design, branding, logos, graphics, and original educational content created by Skilvyn are the property of Heliophania Anamorphe Private Limited, subject to applicable law and third-party rights.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">2. Licence</h4>
        <p>
          Users receive a limited, non-exclusive, non-transferable, revocable licence to use the Platform for authorised educational purposes. No ownership rights are transferred.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">3. User Content</h4>
        <p>
          Users retain ownership of content they submit, but grant Skilvyn a licence to use it for platform operation and educational purposes.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">4. Copyright Infringement</h4>
        <p>
          If you believe your copyright has been infringed, contact us at <span className="text-[#2563EB]">admin@skilvyn.com</span> with details.
        </p>
      </div>
    ),
  },
  {
    id: 'educational-disclaimer',
    title: 'Educational Content Disclaimer',
    icon: <BookOpen size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          Skilvyn provides educational resources, progress tracking, and learning tools. We do not guarantee specific academic outcomes.
        </p>
        <p>
          Progress data is intended for educational monitoring and should not be treated as an absolute measure of a student's abilities or future performance.
        </p>
        <p>
          Educational content is provided for informational and learning purposes only. It is not professional advice. Schools and educators should independently verify information.
        </p>
      </div>
    ),
  },
  {
    id: 'progress-disclaimer',
    title: 'Progress Tracking Disclaimer',
    icon: <TrendingUp size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          Progress records maintained on Skilvyn are based on data entered by authorised personnel. They may contain errors or delays. Progress metrics are educational indicators and are not medical, psychological, or professional diagnoses.
        </p>
        <p>
          Schools and authorised personnel remain responsible for reviewing educational decisions. Progress information should not be used as the sole basis for high‑stakes decisions about a child.
        </p>
      </div>
    ),
  },
  {
    id: 'website-disclaimer',
    title: 'Website Disclaimer',
    icon: <AlertCircle size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          The Skilvyn website and Platform are provided "as is". We do not guarantee uninterrupted access, error‑free content, or that the Platform will meet your expectations.
        </p>
        <p>
          We may change or discontinue features without notice. We are not liable for any damages arising from use of the website or Platform.
        </p>
      </div>
    ),
  },
  {
    id: 'third-party',
    title: 'Third‑Party Services Policy',
    icon: <ExternalLink size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          Skilvyn may integrate with or link to third‑party services such as cloud hosting, analytics, authentication, communications, or other technology services used to operate and improve the Platform. These third parties have their own privacy and security practices. Skilvyn is not responsible for their independent content, policies, or practices.
        </p>
        <p>
          We do not endorse any third‑party websites. Use them at your own risk.
        </p>
      </div>
    ),
  },
  {
    id: 'data-security',
    title: 'Data Security & Breach Notice',
    icon: <Server size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          We implement reasonable security measures to protect personal data. If a data breach occurs, we will handle it in accordance with applicable law and our incident‑response procedures. Affected users and regulators will be notified as legally required.
        </p>
        <p>
          For reporting a security vulnerability, contact us at <span className="text-[#2563EB]">admin@skilvyn.com</span>.
        </p>
      </div>
    ),
  },
  {
    id: 'data-retention',
    title: 'Data Retention & Deletion Policy',
    icon: <Clock size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          We retain personal data only for as long as reasonably necessary for the purposes for which it was collected, to provide services, comply with legal obligations, resolve disputes, and protect legitimate interests, subject to applicable law.
        </p>
        <p>
          When data is no longer needed, we will delete or anonymise it securely, unless we are required to retain it by law.
        </p>
        <p>
          Requests for deletion should be directed to <span className="text-[#2563EB]">admin@skilvyn.com</span>.
        </p>
      </div>
    ),
  },
  {
    id: 'user-rights',
    title: 'User Rights & Data Requests',
    icon: <Eye size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          Subject to applicable law, users may have the right to access, correct, delete, or restrict processing of their personal data. You may also withdraw consent where it is the legal basis.
        </p>
        <p>
          To exercise these rights, contact <span className="text-[#2563EB]">admin@skilvyn.com</span>. We will respond within a reasonable time in accordance with law.
        </p>
      </div>
    ),
  },
  {
    id: 'cookies',
    title: 'Cookies & Tracking Technologies',
    icon: <Zap size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          We use essential cookies for platform functionality. We may also use analytics cookies to improve user experience. We do not use third‑party tracking for advertising.
        </p>
        <p>
          You can manage cookie preferences through your browser settings. By using the Platform, you consent to our use of cookies as described.
        </p>
      </div>
    ),
  },
  {
    id: 'communications',
    title: 'Communications & Notifications',
    icon: <Mail size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          We may send you service‑related notifications, updates, and legal notices. You can opt out of non‑essential communications by contacting support.
        </p>
        <p>
          For any communication, please use the contact details in the Contact section.
        </p>
      </div>
    ),
  },
  {
    id: 'grievance',
    title: 'Grievance Redressal Policy',
    icon: <Shield size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          We are committed to addressing complaints fairly and promptly.
        </p>
        <h4 className="font-semibold text-[#0A0F1A]">Grievance Officer</h4>
        <p>
          Designation: <span className="text-[#2563EB]">Aditya Raj Saxena, Director</span>
        </p>
        <p>
          Email: <span className="text-[#2563EB]">admin@skilvyn.com</span>
        </p>
        <p>
          Address: <span className="text-[#2563EB]">34/58/09, Om Vihar, Pani ki Tanki, Kamla Nagar, Taj Nagari, Agra, Agra – 282004, Uttar Pradesh</span>
        </p>
        <p>
          Please include "Grievance – Skilvyn" in the subject line. Provide sufficient detail to enable investigation.
        </p>
      </div>
    ),
  },
  {
    id: 'limitation-liability',
    title: 'Limitation of Liability',
    icon: <AlertCircle size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          To the maximum extent permitted by applicable law, Skilvyn and Heliophania Anamorphe Private Limited shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of the Platform.
        </p>
        <p>
          To the maximum extent permitted by applicable law, our total aggregate liability for any claims arising out of or relating to the Platform shall be limited to the extent permitted by applicable law.
        </p>
        <p>
          Nothing in this clause excludes or limits liability that cannot be excluded under applicable law.
        </p>
      </div>
    ),
  },
  {
    id: 'indemnification',
    title: 'Indemnification',
    icon: <Shield size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          You agree to indemnify, defend, and hold harmless Heliophania Anamorphe Private Limited and its affiliates from any claims, losses, damages, liabilities, and expenses arising from your use of the Platform, violation of these Terms, or infringement of any third‑party rights.
        </p>
        <p>
          Schools and institutions shall also indemnify Skilvyn for claims arising from their provision of student data or misuse of the Platform by their authorised users.
        </p>
      </div>
    ),
  },
  {
    id: 'governing-law',
    title: 'Governing Law & Jurisdiction',
    icon: <Building size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          These Terms and any disputes relating to them shall be governed by the laws of India. The courts of Agra, Uttar Pradesh shall have exclusive jurisdiction.
        </p>
        <p>
          We encourage resolution through mutual discussion before litigation.
        </p>
      </div>
    ),
  },
  {
    id: 'changes',
    title: 'Changes to Terms & Policies',
    icon: <Clock size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          We may revise these Terms and Policies from time to time. The latest version will be published with a new "Last Updated" date. For material changes, we will provide additional notice, for example via email or a banner on the Platform.
        </p>
        <p>
          Continued use after changes constitutes acceptance.
        </p>
      </div>
    ),
  },
  {
    id: 'suspension',
    title: 'Account Suspension / Termination',
    icon: <X size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          We may suspend or terminate your access to the Platform if we reasonably believe:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>You have violated these Terms.</li>
          <li>There is a security risk.</li>
          <li>Your account has been compromised.</li>
          <li>There is fraud or misuse.</li>
          <li>Required by law or at the request of a school/institution.</li>
        </ul>
        <p>
          You may also request account termination by contacting support. Termination does not affect data retention obligations.
        </p>
      </div>
    ),
  },
  {
    id: 'school-data-responsibility',
    title: 'School‑Provided Data Responsibility',
    icon: <School size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          Schools are responsible for:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Ensuring they have appropriate authority to provide student information.</li>
          <li>Providing accurate and up‑to‑date information.</li>
          <li>Not uploading information they are not authorised to share.</li>
          <li>Maintaining confidentiality of institutional credentials.</li>
          <li>Promptly notifying Skilvyn of any unauthorised access or suspected misuse.</li>
        </ul>
        <p>
          Skilvyn remains responsible for its own processing activities as a Data Fiduciary or Processor, as applicable.
        </p>
      </div>
    ),
  },
  {
    id: 'parent-consent',
    title: 'Parent / Guardian Consent & Responsibilities',
    icon: <Users size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          Parents and guardians should:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Understand that schools may provide student data to Skilvyn.</li>
          <li>Review school policies regarding data sharing.</li>
          <li>Contact the school or Skilvyn with any privacy concerns.</li>
          <li>Ensure their child complies with acceptable use policies.</li>
        </ul>
        <p>
          Where required by applicable law, Skilvyn will obtain or facilitate verifiable parental consent before processing children's personal data.
        </p>
      </div>
    ),
  },
  {
    id: 'student-responsibilities',
    title: 'Student Responsibilities',
    icon: <User size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          Students are expected to:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Keep login credentials confidential.</li>
          <li>Not impersonate other students.</li>
          <li>Not attempt unauthorised access.</li>
          <li>Not upload harmful or malicious material.</li>
          <li>Not misuse educational content.</li>
          <li>Not copy or distribute proprietary content without permission.</li>
          <li>Not interfere with the Platform.</li>
          <li>Report suspicious activity to a teacher or administrator.</li>
        </ul>
      </div>
    ),
  },
  {
    id: 'availability',
    title: 'Platform Availability & Service Continuity',
    icon: <Server size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          We strive to keep the Platform available. However, we do not guarantee uninterrupted or error‑free service. We may perform maintenance, updates, or improvements that cause temporary downtime.
        </p>
        <p>
          We are not liable for any losses arising from service unavailability, to the extent permitted by law.
        </p>
      </div>
    ),
  },
  {
    id: 'ai-disclaimer',
    title: 'AI / Automated Systems Disclaimer',
    icon: <Zap size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          Skilvyn may incorporate AI‑assisted features. If so, AI outputs may be inaccurate, incomplete, or biased. They should be reviewed by qualified educators and should not be relied upon for high‑stakes decisions. AI does not replace professional educational judgment.
        </p>
        <p>
          We are not liable for any decisions made based on AI outputs to the extent permitted by law.
        </p>
      </div>
    ),
  },
  {
    id: 'legal-notices',
    title: 'Legal Notices & Contact',
    icon: <Mail size={18} />,
    content: (
      <div className="space-y-4 text-[#4A5A7A] text-sm leading-relaxed">
        <p>
          All legal notices, requests, or complaints should be sent to:
        </p>
        <div className="bg-[#F8FAFC] p-4 rounded-lg border border-[#E2E8F0] space-y-1 text-sm">
          <p><strong>Heliophania Anamorphe Private Limited</strong></p>
          <p><span className="text-[#4A5A7A]">Brand/Product:</span> Skilvyn</p>
          <p><span className="text-[#4A5A7A]">Registered Office:</span> <span className="text-[#2563EB]">34/58/09, Om Vihar, Pani ki Tanki, Kamla Nagar, Taj Nagari, Agra, Agra – 282004, Uttar Pradesh</span></p>
          <p><span className="text-[#4A5A7A]">CIN:</span> <span className="text-[#2563EB]">U26521UP2025PTC230241</span></p>
          <p><span className="text-[#4A5A7A]">Legal Enquiries:</span> <span className="text-[#2563EB]">admin@skilvyn.com</span></p>
          <p><span className="text-[#4A5A7A]">Privacy Enquiries:</span> <span className="text-[#2563EB]">admin@skilvyn.com</span></p>
          <p><span className="text-[#4A5A7A]">Grievances:</span> <span className="text-[#2563EB]">admin@skilvyn.com</span></p>
          <p><span className="text-[#4A5A7A]">Support:</span> <span className="text-[#2563EB]">admin@skilvyn.com</span></p>
          <p><span className="text-[#4A5A7A]">Security:</span> <span className="text-[#2563EB]">admin@skilvyn.com</span></p>
        </div>
      </div>
    ),
  },
];

// ============================================================
// MAIN COMPONENT
// ============================================================

const LegalPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [activeSection, setActiveSection] = useState<string>(() => {
    const tab = (searchParams.get('tab') || window.location.hash.replace('#', '')).toLowerCase();
    const aliases: Record<string, string> = {
      terms: 'terms-of-use',
      privacy: 'privacy-policy',
      'data-privacy': 'data-privacy',
      refund: 'refund-policy',
      'no-refund': 'refund-policy',
      techsphere: 'techsphere-terms',
      partner: 'affiliate-terms',
      affiliate: 'affiliate-terms',
    };
    const id = aliases[tab] || tab;
    return policyData.some((p) => p.id === id) ? id : policyData[0]?.id || '';
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const filteredPolicies = useMemo(() => {
    if (!search.trim()) return policyData;
    const q = search.toLowerCase().trim();
    return policyData.filter(p => 
      p.title.toLowerCase().includes(q) || 
      p.id.includes(q) ||
      (typeof p.content === 'string' && p.content.toLowerCase().includes(q))
    );
  }, [search]);

  const activePolicy = policyData.find(p => p.id === activeSection) || policyData[0];

  const copyLink = (id: string) => {
    const url = `${window.location.origin}${window.location.pathname}#${id}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  return (
    <div className="min-h-screen bg-[#F5F7FB] text-[#0F172A]">
      {/* Header */}
      <div className="bg-white border-b border-[#E2E8F0] sticky top-0 z-20 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="text-[#0F172A] font-bold text-xl">Skilvyn</div>
              <span className="text-[#64748B] text-sm font-medium hidden sm:inline">Legal Centre</span>
            </div>
            {/* Search */}
            <div className="flex-1 max-w-md mx-4 hidden md:block">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
                <input
                  type="text"
                  placeholder="Search legal policies..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
            </div>
            <button
              onClick={() => setIsMobileNavOpen(!isMobileNavOpen)}
              className="md:hidden p-2 rounded-lg hover:bg-[#F1F5F9] transition"
            >
              {isMobileNavOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile search */}
      <div className="md:hidden px-4 py-2 bg-white border-b border-[#E2E8F0]">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
          <input
            type="text"
            placeholder="Search legal policies..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>
      </div>

      {/* Main content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col md:flex-row gap-6">
          {/* Sidebar navigation */}
          <nav className={`w-full md:w-64 shrink-0 ${isMobileNavOpen ? 'block' : 'hidden md:block'}`}>
            <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto">
              <div className="p-2">
                <div className="text-xs font-medium text-[#64748B] uppercase tracking-wider px-3 py-2">Policies</div>
                {filteredPolicies.map((policy) => (
                  <button
                    key={policy.id}
                    onClick={() => {
                      setActiveSection(policy.id);
                      setIsMobileNavOpen(false);
                      document.getElementById(policy.id)?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className={`w-full flex items-center gap-2 px-3 py-2 text-sm rounded-lg transition ${
                      activeSection === policy.id
                        ? 'bg-[#2563EB] text-white'
                        : 'text-[#0F172A] hover:bg-[#F1F5F9]'
                    }`}
                  >
                    <span className={activeSection === policy.id ? 'text-white' : 'text-[#64748B]'}>
                      {policy.icon}
                    </span>
                    <span className="truncate text-left">{policy.title}</span>
                  </button>
                ))}
              </div>
            </div>
          </nav>

          {/* Content area */}
          <div className="flex-1 min-w-0">
            <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-sm p-6 sm:p-8">
              <div className="mb-6 pb-4 border-b border-[#E2E8F0]">
                <div className="flex items-start justify-between">
                  <div>
                    <h1 className="text-2xl font-bold text-[#0F172A] flex items-center gap-2">
                      {activePolicy.icon}
                      {activePolicy.title}
                    </h1>
                    <p className="text-sm text-[#64748B] mt-1">
                      Last Updated: <span className="font-medium">4 December 2026</span>
                    </p>
                  </div>
                  <button
                    onClick={() => copyLink(activePolicy.id)}
                    className="p-2 rounded-lg hover:bg-[#F1F5F9] transition text-[#64748B] hover:text-[#2563EB]"
                    aria-label="Copy link to section"
                  >
                    {copiedId === activePolicy.id ? <Check size={18} className="text-green-500" /> : <LinkIcon size={18} />}
                  </button>
                </div>
              </div>

              <div id={activePolicy.id} className="prose prose-sm max-w-none">
                {activePolicy.content}
              </div>

              {/* Navigation between sections */}
              <div className="mt-8 pt-4 border-t border-[#E2E8F0] flex justify-between">
                {(() => {
                  const idx = policyData.findIndex(p => p.id === activeSection);
                  const prev = idx > 0 ? policyData[idx - 1] : null;
                  const next = idx < policyData.length - 1 ? policyData[idx + 1] : null;
                  return (
                    <>
                      {prev ? (
                        <button
                          onClick={() => {
                            setActiveSection(prev.id);
                            document.getElementById(prev.id)?.scrollIntoView({ behavior: 'smooth' });
                          }}
                          className="flex items-center gap-1 text-sm text-[#2563EB] hover:underline"
                        >
                          <ChevronRight size={16} className="rotate-180" /> {prev.title}
                        </button>
                      ) : <div />}
                      {next ? (
                        <button
                          onClick={() => {
                            setActiveSection(next.id);
                            document.getElementById(next.id)?.scrollIntoView({ behavior: 'smooth' });
                          }}
                          className="flex items-center gap-1 text-sm text-[#2563EB] hover:underline"
                        >
                          {next.title} <ChevronRight size={16} />
                        </button>
                      ) : <div />}
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-white border-t border-[#E2E8F0] mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[#64748B]">
            <ContactLinks />
          </div>
          
        </div>
      </footer>
    </div>
  );
};

export default LegalPage;