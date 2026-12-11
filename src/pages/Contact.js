import styled from 'styled-components';
import NavBar from '../components/layout/Navbar';
import {Snackbar} from "@mui/material";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Box from "@mui/material/Box";
import {useRef, useState} from "react";
import {useTranslation} from "react-i18next";
import useTurnstile from "../hooks/useTurnstile";
import {DesignSelect} from "../components/panel/DesignSelect";
import {PageContainer, PageLead, PageTitle, PrimaryButton} from "../components/layout/PageHero";

// Figma v3.2 "Contact Us"
const ContactPageContent = styled.div`
    width: 100%;
    display: flex;
    flex-direction: column;
    margin: 0 auto;
    background:white;
    min-height:100vh;
    text-align:left;
`;

// White at the top, fading to light blue behind the lower half of the form
const Hero = styled.section`
    position: relative;
    padding: 89px 0 121px;
    background: linear-gradient(180deg, #ffffff 0px, #ffffff 463px, rgba(65, 182, 230, 0.25) 100%);
    @media (max-width: 600px) { padding: 40px 0 64px; }
`;

// Decorative 2x2 circles at the left
const Circles = styled.div`
    position: absolute;
    left: max(2rem, calc(50% - 592px));
    top: 561px;
    display: grid;
    grid-template-columns: 125px 125px;
    span { display: block; width: 125px; height: 125px; border-radius: 50%; }
    @media (max-width: 900px) { display: none; }
`;

const Form = styled(Box)`
    display: grid;
    grid-template-columns: 215px 215px;
    column-gap: 33px;
    row-gap: 26px;
    justify-content: end;
    margin-top: 81px;
    @media (max-width: 600px) {
        grid-template-columns: 1fr;
        margin-top: 40px;
    }
`;

const Field = styled.div`
    display: flex;
    flex-direction: column;
    gap: 10px;
    ${({ $wide }) => $wide ? 'grid-column: 1 / -1; justify-self: end; width: 355px; max-width: 100%;' : ''}
    ${({ $column }) => $column ? `grid-column: ${$column};` : ''}
    @media (max-width: 600px) {
        grid-column: 1;
        width: 100%;
    }
`;

const FieldLabel = styled.label`
    font-family: 'Space Grotesk', sans-serif;
    font-size: 16px;
    color: #444444;
`;

const SubmitRow = styled.div`
    grid-column: 1 / -1;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 8px;
    margin-top: 14px;
`;

const fieldSx = {
  '& .MuiOutlinedInput-root': {
    borderRadius: '8px',
    background: '#ffffff',
    fontFamily: 'Space Grotesk, sans-serif',
    fontSize: '16px',
    color: '#444444',
    '& fieldset, &:hover fieldset, &.Mui-focused fieldset': { border: '1px solid #005899' },
    '&.Mui-focused fieldset': { boxShadow: '0 0 0 2px rgba(65, 182, 230, 0.4)' },
    '&.Mui-error fieldset': { borderColor: '#E4002B' },
  },
  '& .MuiOutlinedInput-input': { height: '47px', padding: '0 15px', boxSizing: 'border-box' },
  '& .MuiFormHelperText-root': { margin: '4px 0 0', fontFamily: 'Space Grotesk, sans-serif' },
};

const messageSx = {
  ...fieldSx,
  '& .MuiOutlinedInput-root': { ...fieldSx['& .MuiOutlinedInput-root'], padding: '12px 15px', alignItems: 'flex-start', minHeight: '160px' },
  '& .MuiOutlinedInput-input': { padding: 0 },
};

// The English `value` is what gets submitted to the Google Sheet / Slack, so it must stay English;
// only the displayed label is translated (via `key`).
const messageTypes = [
  { key: 'general', value: 'General' },
  { key: 'bugReport', value: 'Bug Report or Error' },
  { key: 'dataQuestion', value: 'Data Question' },
  { key: 'featureRequest', value: 'Feature Request' },
  { key: 'technical', value: 'Technical or Open Source Questions' },
  { key: 'press', value: 'Press or Media' },
];

const Contact = () => {
  const { t } = useTranslation('contact');
  const turnstileContainerRef = useRef(null);
  const getTurnstileToken = useTurnstile(turnstileContainerRef, 'contact');

  // Form state
  const [formData, setFormData] = useState({
    Category: 'General',
    Contact_Name: '',
    Contact_Email: '',
    Contact_Phone: '',
    Message: ''
  });
  const handleChange = (e) => {
    const propName = e.target.name;
    const propValue = e.target.value;
    setFormData({ ...formData, [propName]: propValue });
    isValid(formData, propName, propValue);
  };

  // Success confirmation
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const handleClose = () => {
    setSubmitted(false);
    setSubmitting(false);
  }

  // Error state + Validation
  // formErrors holds translation keys (e.g. 'errors.nameRequired'), translated at render time.
  const emailRegexPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  const phoneRegexPattern = /^(\+\d{1,2}\s?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}$/;
  const [formErrors, setFormErrors] = useState({
    Category: '',
    Contact_Name: '',
    Contact_Email: '',
    Contact_Phone: '',
    Message: ''
  });

  const isValidName = (propValue) => {
    if (!propValue) {
      setFormErrors(prev => ({ ...prev, Contact_Name: 'errors.nameRequired' }));
      return false;
    }
    setFormErrors(prev => ({ ...prev, Contact_Name: '' }));
    return true;
  }

  const isValidEmail = (propValue) => {
    if (!propValue) {
      setFormErrors(prev => ({ ...prev, Contact_Email: 'errors.emailRequired' }));
      return false;
    } else if (!emailRegexPattern.test(propValue)) {
      setFormErrors(prev => ({ ...prev, Contact_Email: 'errors.emailInvalid' }));
      return false;
    }
    setFormErrors(prev => ({ ...prev, Contact_Email: '' }));
    return true;
  }

  const isValidPhone = (propValue) => {
    if (!propValue) {
      // Empty is a valid case for phone (which is optional)
      setFormErrors(prev => ({ ...prev, Contact_Phone: '' }));
      return true;
    } else if (!phoneRegexPattern.test(propValue)) {
      setFormErrors(prev => ({ ...prev, Contact_Phone: 'errors.phoneInvalid' }));
      return false;
    }
    setFormErrors(prev => ({ ...prev, Contact_Phone: '' }));
    return true;
  }

  const isValidMessage = (propValue) => {
    if (!propValue) {
      setFormErrors(prev => ({ ...prev, Message: 'errors.messageRequired' }));
      return false;
    }
    setFormErrors(prev => ({ ...prev, Message: '' }));
    return true;
  }

  const isValid = (formState, propName, propValue) => {
    switch(propName) {
      // If no propName is provided, then we validate entire form
      default: {
        let valid = true;
        ['Contact_Name', 'Contact_Email', 'Contact_Phone', 'Message'].forEach((propName) => {
            const propValue = formState[propName];
            if (!isValid(formState, propName, propValue)) {
              valid = false;
            }
          }
        );
        return valid;
      }
      case 'Category': {
        return !!propValue;
      }
      case 'Contact_Name': {
        return isValidName(propValue);
      }
      case 'Contact_Email': {
        return isValidEmail(propValue);
      }
      case 'Contact_Phone': {
        return isValidPhone(propValue);
      }
      case 'Message': {
        return isValidMessage(propValue);
      }
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isValid(formData)) {
      try {
        setSubmitting(true);
        setSubmitError('');

        // Get a Cloudflare Turnstile token; the Netlify Function verifies it and
        // then forwards the message to the Google Sheet and Slack.
        let turnstileToken;
        try {
          turnstileToken = await getTurnstileToken();
        } catch (err) {
          console.error(err);
          throw new Error(t('errors.humanCheckFailed'));
        }
        const response = await fetch('/.netlify/functions/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...formData, turnstileToken, pageUrl: window.location.href })
        });
        if (!response.ok) {
          const { error } = await response.json().catch(() => ({}));
          // The server's reason is English-only: log it, and show the visitor a translated message
          console.error('Contact form submission failed:', response.status, error);
          throw new Error(t('errors.sendFailed'));
        }

        // Clear out the form and notify the user
        setFormData({Category: 'General', Contact_Name: '', Contact_Email: '', Message: '', Contact_Phone: ''});

        // Notify the user of success
        setSubmitted(true);
      } catch (err) {
        console.error(err);
        setSubmitError(err.message || t('errors.sendFailed'));
      } finally {
        setSubmitting(false);
      }
    }
  };

  const fieldProps = (name) => ({
    name,
    id: `contact-${name}`,
    value: formData[name],
    onChange: handleChange,
    error: !!formErrors[name],
    helperText: formErrors[name] && t(formErrors[name]),
    fullWidth: true,
    sx: fieldSx,
  });

  return (
    <ContactPageContent>
      <NavBar />

      <Hero>
        <Circles aria-hidden={'true'}>
          <span style={{ background: '#005899' }} />
          <span style={{ background: '#E1F1FA' }} />
          <span style={{ background: '#41B6E6' }} />
          <span style={{ background: '#CFE4EF' }} />
        </Circles>

        <PageContainer>
          <PageTitle>{t('title')}</PageTitle>
          <PageLead>{t('intro')}</PageLead>

          <Form component="form" noValidate onSubmit={handleSubmit}>
            <Field $wide>
              <FieldLabel htmlFor="message-type-select">{t('form.purpose')}</FieldLabel>
              <DesignSelect id="message-type-select" name="Category" width={'100%'} value={formData.Category}
                            onChange={(e) => handleChange({ target: { name: 'Category', value: e.target.value } })}>
                {messageTypes.map((type) =>
                  <MenuItem key={`select-option-${type.key}`} value={type.value}>{t(`messageTypes.${type.key}`)}</MenuItem>
                )}
              </DesignSelect>
            </Field>

            <Field>
              <FieldLabel htmlFor="contact-Contact_Name">{t('form.name')}*</FieldLabel>
              <TextField {...fieldProps('Contact_Name')} required autoComplete="name" />
            </Field>
            <Field>
              <FieldLabel htmlFor="contact-Contact_Email">{t('form.email')}*</FieldLabel>
              <TextField {...fieldProps('Contact_Email')} type="email" required autoComplete="email" />
            </Field>
            <Field $column={2}>
              <FieldLabel htmlFor="contact-Contact_Phone">{t('form.phone')}</FieldLabel>
              <TextField {...fieldProps('Contact_Phone')} type="tel" autoComplete="tel" sx={{ ...fieldSx, '& .MuiOutlinedInput-root': { ...fieldSx['& .MuiOutlinedInput-root'], background: 'transparent' } }} />
            </Field>
            <Field $wide>
              <FieldLabel htmlFor="contact-Message">{t('form.message')}</FieldLabel>
              <TextField {...fieldProps('Message')} required multiline minRows={5} maxRows={12} sx={messageSx} />
            </Field>

            <SubmitRow>
              {/* Cloudflare Turnstile: hidden unless the visitor needs to complete a challenge */}
              <Box ref={turnstileContainerRef} sx={{ display: 'flex', justifyContent: 'center' }} />
              <PrimaryButton type="submit" variant="contained" loading={submitting}>{t('form.submit')} &rarr;</PrimaryButton>
            </SubmitRow>
          </Form>

          <Snackbar
            open={submitted}
            anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
            autoHideDuration={6000}
            onClose={handleClose}
            message={t('form.sentConfirmation')}
          />
          <Snackbar
            open={!!submitError}
            anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
            autoHideDuration={8000}
            onClose={() => setSubmitError('')}
            message={submitError}
          />
        </PageContainer>
      </Hero>

      <NavBar asFooter={true} />
    </ContactPageContent>
  );
}

export default Contact;
