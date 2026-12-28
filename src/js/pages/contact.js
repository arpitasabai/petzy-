/* PETZY Contact & Enquiry Us View */
import { siteData } from '../data.js';
import { showToast } from '../components/toast.js';
import { renderBackButton } from '../components/back-button.js';
import { renderIntlPhoneInput, getIntlPhoneValue } from '../components/phone-input.js';
import { getCurrentUser, getAuthSessionToken, establishBackendSession } from '../services/auth.js';

export function renderContact() {
  const user = getCurrentUser();
  return `
    <!-- Contact Hero -->
    <section class="inner-page-hero animate-fade-up">
      <div class="container">
        ${renderBackButton('#/')}
        <div class="section-badge coral" style="background: var(--color-soft-coral); color: var(--color-white); border: none;">
          <i class="fa-solid fa-phone"></i>
          <span>We're Here 24/7</span>
        </div>
        <h1>Contact PETZY Veterinary Care</h1>
        <p>Schedule a routine wellness exam, consult our surgical team, or connect with our 24/7 emergency care department.</p>
      </div>
    </section>

    <!-- Main Contact Layout -->
    <section class="section">
      <div class="container">
        <div class="contact-grid-wrap">
          
          <!-- Contact Form -->
          <div class="contact-form-container">
            <div class="section-badge">
              <i class="fa-solid fa-paper-plane"></i>
              <span>Direct Inquiry</span>
            </div>
            <h2 style="font-size: 1.85rem; margin-bottom: 0.5rem;">Request an Appointment or Send a Message</h2>
            <p style="margin-bottom: 2rem; color: var(--color-charcoal-muted);">Fill out the form below and our care concierge will confirm your appointment within 2–4 hours.</p>

            <form id="main-contact-form">
              <div id="contact-enquiry-confirm" style="display:none;margin-bottom:1.25rem;padding:1rem 1.15rem;border-radius:12px;background:#e6f4ea;border:1px solid #b7e1c4;color:#1e6b3a;"></div>
              <div class="form-row-2">
                <div class="form-group">
                  <label class="form-label" for="contact-fullname">Full Name *</label>
                  <input type="text" id="contact-fullname" class="form-input" placeholder="e.g. Jessica Miller" required value="${user?.name ? String(user.name).replace(/"/g, '&quot;') : ''}">
                </div>
                <div class="form-group">
                  <label class="form-label" for="contact-user-email">Email Address *</label>
                  <input type="email" id="contact-user-email" class="form-input" placeholder="e.g. jessica@example.com" required value="${user?.email ? String(user.email).replace(/"/g, '&quot;') : ''}">
                </div>
              </div>

              <div class="form-row-2">
                <div class="form-group">
                  <label class="form-label" for="contact-user-phone">Phone Number *</label>
                  ${renderIntlPhoneInput({ id: 'contact-user-phone', placeholder: '98765 43210', required: true, initialValue: user?.phone || '' })}
                </div>
                <div class="form-group">
                  <label class="form-label" for="contact-order-id">Related Order ID (Optional)</label>
                  <input type="text" id="contact-order-id" class="form-input" placeholder="e.g. ORD-...">
                </div>
              </div>

              <div class="form-row-2">
                <div class="form-group">
                  <label class="form-label" for="contact-reason">Enquiry Category *</label>
                  <select id="contact-reason" class="form-select" required>
                    <option value="General Enquiry">General Enquiry</option>
                    <option value="Pet Shop Order">Pet Shop Order &amp; Delivery</option>
                    <option value="Product Question">Product &amp; Nutrition Question</option>
                    <option value="Returns & Refunds">Returns, Refunds &amp; Cancellations</option>
                    <option value="Veterinary Consultation">Veterinary Consultation</option>
                    <option value="Vaccination & Immunity">Vaccination &amp; Immunity</option>
                    <option value="Spa & Medical Grooming">Spa &amp; Medical Grooming</option>
                    <option value="Dental Cleaning & Exam">Dental Cleaning &amp; Exam</option>
                    <option value="Surgical Consultation">Surgical Consultation</option>
                    <option value="Urgent Emergency Care">Urgent Emergency Care</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="contact-subject">Subject *</label>
                  <input type="text" id="contact-subject" class="form-input" placeholder="Brief summary of your enquiry" required>
                </div>
              </div>

              <div class="form-group">
                <label class="form-label" for="contact-user-message">Message or Details *</label>
                <textarea id="contact-user-message" class="form-textarea" placeholder="Tell us about your order, product question, or pet's care needs..." required></textarea>
              </div>

              <button type="submit" id="contact-submit-btn" class="btn btn-teal btn-lg" style="width: 100%;">
                <i class="fa-solid fa-paper-plane"></i>
                <span>Submit Enquiry</span>
              </button>
            </form>
          </div>

          <!-- Contact Info Cards & Map -->
          <div class="contact-info-list">
            
            <div class="contact-info-card hover-card-lift">
              <div class="contact-info-icon"><i class="fa-solid fa-hospital"></i></div>
              <div>
                <h4 style="color: var(--color-forest-green); margin-bottom: 0.25rem;">Flagship Hospital Address</h4>
                <p style="font-size: 0.95rem; color: var(--color-charcoal);">${siteData.brand.address}</p>
                <p style="font-size: 0.85rem; color: var(--color-charcoal-muted); margin-top: 0.2rem;">Free valet parking for pet parents</p>
              </div>
            </div>

            <div class="contact-info-card hover-card-lift">
              <div class="contact-info-icon"><i class="fa-solid fa-phone-volume"></i></div>
              <div>
                <h4 style="color: var(--color-forest-green); margin-bottom: 0.25rem;">Phone & 24/7 Hotline</h4>
                <p style="font-size: 0.95rem; color: var(--color-charcoal); margin-bottom: 0.2rem;">Appointments: <strong>${siteData.brand.phone}</strong></p>
                <p style="font-size: 0.88rem; color: var(--color-soft-coral); font-weight: 700;">Emergency: ${siteData.brand.emergencyPhone}</p>
              </div>
            </div>

            <div class="contact-info-card hover-card-lift">
              <div class="contact-info-icon"><i class="fa-solid fa-envelope"></i></div>
              <div>
                <h4 style="color: var(--color-forest-green); margin-bottom: 0.25rem;">Email Care Desk</h4>
                <p style="font-size: 0.95rem; color: var(--color-charcoal);">${siteData.brand.email}</p>
                <p style="font-size: 0.85rem; color: var(--color-charcoal-muted); margin-top: 0.2rem;">Replies within 2 hours during clinic hours</p>
              </div>
            </div>

            <div class="contact-info-card hover-card-lift">
              <div class="contact-info-icon"><i class="fa-solid fa-clock"></i></div>
              <div>
                <h4 style="color: var(--color-forest-green); margin-bottom: 0.25rem;">Operating Hours</h4>
                <p style="font-size: 0.95rem; color: var(--color-charcoal);">${siteData.brand.hours}</p>
              </div>
            </div>

            <!-- Modern Map Placeholder -->
            <div class="map-placeholder-box">
              <i class="fa-solid fa-map-location-dot" style="font-size: 2.5rem; margin-bottom: 0.5rem; color: var(--color-forest-green);"></i>
              <h4 style="color: var(--color-forest-green); margin-bottom: 0.2rem;">San Francisco Veterinary Center</h4>
              <p style="font-size: 0.85rem; color: var(--color-charcoal-muted); margin: 0;">742 Evergreen Paws Way, Suite 400</p>
            </div>

          </div>

        </div>
      </div>
    </section>
  `;
}

export function setupContactEvents() {
  const form = document.getElementById('main-contact-form');
  const submitBtn = document.getElementById('contact-submit-btn');
  const confirmBox = document.getElementById('contact-enquiry-confirm');

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const customerName = document.getElementById('contact-fullname')?.value.trim() || '';
    const email = document.getElementById('contact-user-email')?.value.trim() || '';
    const phone =
      getIntlPhoneValue('contact-user-phone') ||
      document.getElementById('contact-user-phone')?.value.trim() ||
      '';
    const orderId = document.getElementById('contact-order-id')?.value.trim() || '';
    const category = document.getElementById('contact-reason')?.value || 'General Enquiry';
    const subject = document.getElementById('contact-subject')?.value.trim() || '';
    const message = document.getElementById('contact-user-message')?.value.trim() || '';

    if (!customerName || !email || !phone || !subject || !message) {
      showToast('Please fill in all required enquiry fields.', 'coral', 'fa-solid fa-triangle-exclamation');
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> <span>Submitting...</span>';
    }

    try {
      const user = getCurrentUser();
      let token = getAuthSessionToken();
      if (user && !token) {
        token = await establishBackendSession(user);
      }
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;

      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName,
          email,
          phone,
          orderId,
          category,
          subject,
          message
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not submit your enquiry.');
      }

      const enqId = data.enquiry?.id || 'Submitted';
      if (confirmBox) {
        confirmBox.style.display = 'block';
        confirmBox.innerHTML = `
          <strong><i class="fa-solid fa-circle-check"></i> Enquiry Submitted Successfully!</strong>
          <div style="margin-top:0.25rem;font-size:0.9rem;">
            Your Reference ID is <strong>${enqId}</strong> (Status: <strong>New</strong>). Our team will review and respond shortly.
          </div>
        `;
      }
      showToast(`Enquiry ${enqId} received! Our team will respond shortly.`, 'sage', 'fa-solid fa-circle-check');
      form.reset();
    } catch (err) {
      showToast(err.message || 'Failed to submit enquiry.', 'coral', 'fa-solid fa-triangle-exclamation');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> <span>Submit Enquiry</span>';
      }
    }
  });
}
