import { SUPPORT_EMAIL, BUSINESS as B } from '../lib.jsx'
// TEMPLATE TEXT: review with a lawyer and edit the numbers (cancellation windows, refund days) to match your real policy.
const Page = ({ title, sections }) => (
  <div style={{ maxWidth: 760, margin: '0 auto' }}>
    <h2>{title}</h2>
    <div className="mut">Last updated: November 2026</div>
    {sections.map(([h, ...ps]) => <section key={h}><h3 className="sec">{h}</h3>{ps.map((p, i) => <p key={i}>{p}</p>)}</section>)}
    <p className="mut">Questions? Write to <a href={`mailto:${SUPPORT_EMAIL}`}><u>{SUPPORT_EMAIL}</u></a>.</p>
  </div>
)

export const Terms = () => <Page title="Terms of use" sections={[
  [`About ${B}`, `${B} is an online marketplace where customers find independent makeup artists, book their services and buy makeup and skincare products. Artists are independent professionals, not employees or agents of ${B}, and the service itself is provided by the artist.`],
  ['Accounts', 'You log in with your email address. Give accurate information and keep your email account secure. You are responsible for activity on your account. You must be 18 or older to use the service.'],
  ['Bookings and payments', `Artists set their own prices. The price shown is the price you pay. ${B} charges artists a 10% commission on each booking, which is not added on top for you. Bookings are paid online through Razorpay. A booking is confirmed only when the artist accepts it. If the artist declines, you are refunded in full.`],
  ['For artists', `Artists must be approved by ${B} before they appear in search, and we may approve, reject or remove a profile at our discretion. You must give accurate details, keep your availability up to date, arrive on time and upload only photos you own or have permission to use. ${B} deducts its 10% commission from each booking and pays you the remainder after the job is marked completed.`],
  ['Shop', 'Products are sold at the listed price while stock lasts. Delivery usually takes 3-5 days but is not guaranteed. See the Refunds and cancellations page for returns.'],
  ['Reviews and messages', 'Reviews must be honest and based on your own experience. Messages are for booking and order questions. Do not harass others, post unlawful content, or share contact details to avoid platform fees.'],
  ['Liability', `The platform is provided as is. To the extent allowed by law, ${B} is not liable for the quality of an artist's work, allergic or skin reactions, or indirect losses. Tell your artist about allergies or skin conditions before the booking and do a patch test where advised.`],
  ['Changes and governing law', 'We may update these terms. Continuing to use the service means you accept the update. These terms are governed by the laws of India.'],
]} />

export const Privacy = () => <Page title="Privacy policy" sections={[
  ['What we collect', 'Your email address; the name, phone number and addresses you enter; messages; booking and order history; and reviews. Artists also provide a profile, services, portfolio photos and their location so nearby customers can find them.'],
  ['Location', "If you tap Use my location, your browser shares your position with the app to find nearby artists. A customer's location stays in your own browser and is not stored on our servers. An artist's location is stored so it can be used for search."],
  ['Payments', 'Payments are processed by Razorpay. We never see or store your card, UPI or bank details. We keep a payment reference and the amount paid.'],
  ['How we use your data', 'To run bookings and orders, to show an artist the details needed to serve you (your name, phone number and venue address for that booking), to send notifications, to prevent fraud and to improve the service.'],
  ['Who we share it with', 'The artist you book (booking details), Razorpay (payments), our hosting and database provider Supabase, and our email provider for notification emails. We do not sell your personal data.'],
  ['Keeping and deleting data', 'We keep your data while your account is active and as long as needed for legal and accounting purposes. You can ask to see, correct or delete your data by emailing us.'],
  ['Security', 'Data is stored with access rules so users can only see their own records. No system is perfectly secure, so please use a strong email password.'],
  ['Children', `${B} is for people aged 18 and over.`],
  ['Changes', 'If we change this policy we will update the date above.'],
]} />

export const Refunds = () => <Page title="Refunds and cancellations" sections={[
  ['Booking declined or artist cannot attend', 'If an artist declines your paid booking, you receive a full refund to your original payment method. If an artist does not turn up or cancels, contact us within 24 hours for a full refund.'],
  ['Cancelling a booking', 'To cancel, email us your booking details. Cancel at least 48 hours before the appointment: full refund. 24 to 48 hours before: 50% refund. Less than 24 hours before, or a no-show: no refund. Artists may agree to reschedule instead.'],
  ['Unhappy with the service', 'Tell us within 48 hours with photos. We will review it with the artist and may offer a partial or full refund.'],
  ['Cancelling a shop order', 'Cash on delivery orders can be cancelled from My orders while the status is Placed. For orders you have already paid for, contact us before the order ships and we will refund you.'],
  ['Returns', 'If an item arrives damaged, defective or wrong, report it within 48 hours of delivery with photos for a replacement or refund. For hygiene reasons, opened makeup and skincare products cannot be returned.'],
  ['When you get your money', 'Approved refunds go back to the original payment method within 5-7 business days (bank timelines vary). Cash on delivery refunds are sent by bank transfer.'],
]} />
