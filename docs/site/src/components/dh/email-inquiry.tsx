// @ts-nocheck
import { Body, Container, Head, Heading, Html, Img, Link, Preview, Section, Text } from "@react-email/components";
const font = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const images = "https://designs.here/emails";
const ink = "#171717";
const soft = "#5c5c5c";
const faint = "#8a8a8a";
const mono = "ui-monospace, SFMono-Regular, Menlo, monospace";
const body = { margin: 0, padding: "32px 16px", background: "#ffffff", fontFamily: font };
const card = { width: "100%", maxWidth: 400, border: "1px solid #e3e3e0", borderRadius: 10, overflow: "hidden", background: "#ffffff" };
const title = { margin: "0 0 4px", fontSize: 16, lineHeight: "24px", fontWeight: 500, letterSpacing: "-0.02em", color: ink };
const footer = { margin: "16px 0 0", fontSize: 11, lineHeight: "16px", color: faint, textAlign: "center" };
const label = { margin: 0, fontSize: 12, lineHeight: "18px", color: faint };
const value = { margin: 0, fontSize: 13, lineHeight: "20px", color: ink };
const example = {
    name: "Maya",
    email: "name@example.com",
    subject: "New website for our studio",
    message: "We are a team of six and need a new site with a small shop by spring. Could we talk through timing and cost next week?",
    sent: "4 December 2026 at 10:42",
    reply: "within one working day, usually sooner",
};
/* Sent to someone straight after they use the contact form: it says a person
   will reply, and shows them what they wrote. */
export function InquiryEmail(props) {
    const { name, email, subject, message, sent, reply } = { ...example, ...props };
    return (<Html lang="en">
      <Head />
      <Preview>{"We got your message and will reply " + reply + "."}</Preview>
      <Body style={body}>
        <Container style={card}>
          <Section style={{ height: 96, background: "#1647d6 url(" + images + "/dither-header.png) center top / 100% 96px no-repeat" }}>
            <Img src={images + "/logo-white.png"} width={114} height={20} alt="Logoipsum" style={{ display: "block", margin: "20px 24px 56px" }}/>
          </Section>
          <Section style={{ padding: "12px 24px 20px" }}>
            <Heading as="h1" style={title}>We got your message</Heading>
            <Text style={{ margin: 0, fontSize: 13, lineHeight: "20px", color: soft }}>
              Thanks, {name}. A person will read it and reply {reply}.
            </Text>
          </Section>
          <Section style={{ padding: "0 24px" }}>
            <Section style={{ borderRadius: 8, background: "#f7f7f6" }}>
              <Section style={{ padding: "10px 12px 10px" }}>
                <Text style={label}>Subject</Text>
                <Text style={value}>{subject}</Text>
              </Section>
              <Section style={{ padding: "10px 12px 10px", borderTop: "1px solid #e3e3e0" }}>
                <Text style={label}>Your message</Text>
                <Text style={value}>{message}</Text>
              </Section>
            </Section>
          </Section>
          <Section style={{ padding: "16px 24px 26px" }}>
            <Text style={label}>
              Sent {sent} from{" "}
              <Link href={"mailto:" + email} style={{ color: ink, textDecoration: "none" }}>{email}</Link>. Want to add something? Reply to this email.
            </Text>
          </Section>
        </Container>
        <Text style={{ ...footer, fontFamily: mono }}>Logoipsum · 100 Example Street, Springfield</Text>
      </Body>
    </Html>);
}
export default InquiryEmail;
