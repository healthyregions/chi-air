import styled from 'styled-components';
import { NavBar } from '../../components';
import {Snackbar} from "@mui/material";
import TextField from "@mui/material/TextField";
import MenuItem from "@mui/material/MenuItem";
import Box from "@mui/material/Box";
import {useState} from "react";
import {DesignSelect} from "../VariablePanel/DesignSelect";
import {PageContainer, PageLead, PageTitle, PrimaryButton} from "../Layout/PageHero";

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
    justify-content: flex-end;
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

const Contact = () => {
  const googleFormUrl = `${process.env.REACT_APP_EMAIL_FORM_URL}`
  const slackFormUrl = `${process.env.REACT_APP_SLACK_FORM_SUBMISSION_URL}`

  const messageTypes = [
    'General',
    'Bug Report or Error',
    'Data Question',
    'Feature Request',
    'Technical or Open Source Questions',
    'Press or Media'
  ];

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
  const handleClose = () => {
    setSubmitted(false);
    setSubmitting(false);
  }

  // Error state + Validation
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
      setFormErrors(prev => ({ ...prev, Contact_Name: 'Name is required' }));
      return false;
    }
    setFormErrors(prev => ({ ...prev, Contact_Name: '' }));
    return true;
  }

  const isValidEmail = (propValue) => {
    if (!propValue) {
      setFormErrors(prev => ({ ...prev, Contact_Email: 'Email is required' }));
      return false;
    } else if (!emailRegexPattern.test(propValue)) {
      setFormErrors(prev => ({ ...prev, Contact_Email: 'Must be a valid email address' }));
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
      setFormErrors(prev => ({ ...prev, Contact_Phone: 'Must be a valid phone number' }));
      return false;
    }
    setFormErrors(prev => ({ ...prev, Contact_Phone: '' }));
    return true;
  }

  const isValidMessage = (propValue) => {
    if (!propValue) {
      setFormErrors(prev => ({ ...prev, Message: 'Please enter your message' }));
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

  const generateURL = async (data, googleFormUrl) => {
    let returnURL = `${googleFormUrl}?Date=${encodeURIComponent(new Date().toISOString().slice(0,10))}`
    for (const property in data){
      returnURL += `&${encodeURIComponent(property)}=${encodeURIComponent(data[property])}`
    }
    return returnURL
  }
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isValid(formData)) {
      try {
        setSubmitting(true);

        // Send feedback to Google Sheet
        const gSheetURL = await generateURL(formData, googleFormUrl);
        await fetch(gSheetURL, {method: 'GET'});

        // Send feedback notification to Slack channel
        let slackText = `Submission from ${window.location.href}`
        slackText += `\n*Name:* ${formData.Contact_Name}`
        slackText += `\n*Email:* ${formData.Contact_Email}`
        slackText += `\n*Phone:* ${formData.Contact_Phone}`
        slackText += `\n*Message Category:* ${formData.Category}`
        slackText += `\n---\n${formData.Message}`
        await fetch(slackFormUrl, {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          method: 'POST',
          body: JSON.stringify({text: slackText})
        });

        // Clear out the form and notify the user
        setFormData({Category: 'General', Contact_Name: '', Contact_Email: '', Message: '', Contact_Phone: ''});

        // Notify the user of success
        setSubmitted(true);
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
    helperText: formErrors[name],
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
          <PageTitle>Contact Us</PageTitle>
          <PageLead>Hit a problem? Want to share feedback or feature suggestions?</PageLead>

          <Form component="form" noValidate onSubmit={handleSubmit}>
            <Field $wide>
              <FieldLabel htmlFor="message-type-select">Purpose</FieldLabel>
              <DesignSelect id="message-type-select" name="Category" width={'100%'} value={formData.Category}
                            onChange={(e) => handleChange({ target: { name: 'Category', value: e.target.value } })}>
                {messageTypes?.map((type, index) =>
                  <MenuItem key={`select-option-${index}`} value={type}>{type}</MenuItem>
                )}
              </DesignSelect>
            </Field>

            <Field>
              <FieldLabel htmlFor="contact-Contact_Name">Name*</FieldLabel>
              <TextField {...fieldProps('Contact_Name')} required autoComplete="name" />
            </Field>
            <Field>
              <FieldLabel htmlFor="contact-Contact_Email">Email*</FieldLabel>
              <TextField {...fieldProps('Contact_Email')} type="email" required autoComplete="email" />
            </Field>
            <Field $column={2}>
              <FieldLabel htmlFor="contact-Contact_Phone">Phone (optional)</FieldLabel>
              <TextField {...fieldProps('Contact_Phone')} type="tel" autoComplete="tel" sx={{ ...fieldSx, '& .MuiOutlinedInput-root': { ...fieldSx['& .MuiOutlinedInput-root'], background: 'transparent' } }} />
            </Field>
            <Field $wide>
              <FieldLabel htmlFor="contact-Message">Message</FieldLabel>
              <TextField {...fieldProps('Message')} required multiline minRows={5} maxRows={12} sx={messageSx} />
            </Field>

            <SubmitRow>
              <PrimaryButton type="submit" variant="contained" loading={submitting}>Submit &rarr;</PrimaryButton>
            </SubmitRow>
          </Form>

          <Snackbar
            open={submitted}
            anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
            autoHideDuration={6000}
            onClose={handleClose}
            message="Feedback has been sent"
          />
        </PageContainer>
      </Hero>

      <NavBar asFooter={true} />
    </ContactPageContent>
  );
}

export default Contact;
