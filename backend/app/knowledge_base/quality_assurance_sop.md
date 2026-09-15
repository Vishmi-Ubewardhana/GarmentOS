# GarmentOS Standard Operating Procedure: Quality Assurance, Defect Classification & Inspection Standards

## Document ID: SOP-QA-001
**Effective Date:** January 1, 2024  
**Applies To:** Quality Controllers, Line QA Auditors, Finishing Inspectors, Production Supervisors  
**Governing Standards:** ISO 9001:2015, AQL 1.5/2.5 Inspection Sampling (ANSI/ASQC Z1.4)

---

## 1. Quality Control Checkpoints

Garment manufacturing quality control is enforced across four distinct barrier stages:

1. **Incoming Fabric Inspection (4-Point System):**
   - 10% of rolls from every fabric consignment are randomly inspected on fabric inspection machines.
   - Defect points awarded per linear yard:
     - Defects up to 3 inches: 1 point
     - Defects over 3 to 6 inches: 2 points
     - Defects over 6 to 9 inches: 3 points
     - Defects over 9 inches or holes: 4 points
   - Acceptable Quality Limit: A roll is rejected if penalty points exceed 40 points per 100 square yards.

2. **In-Line Quality Audit (Traffic Light System):**
   - Inline QA inspectors check 7 consecutive garments per operator every 2 hours.
   - **Green Card:** Zero defects found; operator continues uninterrupted.
   - **Yellow Card:** 1 minor defect found; operator cautioned and machine stitch tension re-checked.
   - **Red Card:** 2 or more defects or 1 major defect found; machine is halted immediately, mechanic called to re-calibrate, and the previous 20 garments are inspected.

3. **End-of-Line (EOL) 100% Inspection:**
   - 100% of finished garments undergo 7-zone visual and dimensional measurement audits before transfer to the washing/finishing department.

4. **Pre-Shipment Final Audit (AQL Standard):**
   - Final statistical audit performed according to **AQL 1.5 Major / AQL 4.0 Minor** acceptable quality limits.

---

## 2. Defect Severity & Classification Matrix

Defects are categorized into three severity levels:

### 2.1 Critical Defects (Zero Tolerance - AQL 0.0)
- **Characteristics:** Defects that compromise end-user safety, violate legal standards, or fail metal detector tests.
- **Examples:**
  - Broken needle fragment inside garment.
  - Sharp object or loose pin embedded in seam.
  - Flammability non-compliance.
  - Severe mold or pesticide odor.
- **Action:** 100% batch quarantine and immediate notification to Plant QA Director.

### 2.2 Major Defects (AQL 1.5)
- **Characteristics:** Defects that impair garment usability, aesthetic appearance, or structural seam integrity.
- **Examples:**
  - Skipped stitches (>2 stitches consecutively).
  - Open seam or broken stitch along structural seams.
  - Visible fabric shading or dye mismatch between panels.
  - Measurement deviation exceeding buyer tolerance limit (+/- 0.5 cm).
  - Oil marks or permanent stains not removable via spot cleaning.
- **Action:** Returned to production line for systematic rework; logged in GarmentOS Defect table.

### 2.3 Minor Defects (AQL 4.0)
- **Characteristics:** Slight workmanship variations that do not affect garment wearability or fit.
- **Examples:**
  - Loose or untrimmed thread ends (>0.5 inch).
  - Slight stitch density variation (+/- 1 SPI).
  - Washable dust or chalk markings.
- **Action:** Trimming and ironing at finishing line without production stoppage.

---

## 3. Rework and Defect Logging Workflow
- When a defect is identified, the QC Inspector logs:
  - `Line ID`, `Worker ID`, `Machine ID`, `Defect Type`, `Severity`, `Root Cause` (e.g. Machine Timing, Needle Heat, Material Flaw, Operator Tension).
- Defect rate alert: If a line's daily defect rate exceeds **3.5%**, the GarmentOS system flags the line as **High Quality Risk** and notifies the Production Manager.
