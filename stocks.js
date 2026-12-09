/**
 * ============================================================================
 * TRADEPULSE XETRA ULTRA – STATISCHE MARKTDATEN, KATALOG & GAMIFICATION-CONFIG
 * ============================================================================
 */

window.STORAGE_KEY = 'tradepulse_xetra_ultra_v1';
window.START_CAPITAL = 100000.00;

// Live-Index-Pills im Header
window.HEADER_INDICES = [
  { id: 'DAX40', label: 'DAX 40', targetSym: 'SAP.DE', base: 25917.05, chgPct: 0.40, unit: '' },
  { id: 'MDAX',  label: 'MDAX',   targetSym: 'P911.DE', base: 30545.04, chgPct: 0.36, unit: '' },
  { id: 'TEC',   label: 'TecDAX', targetSym: 'AIXA.DE', base: 3996.56,  chgPct: 0.59, unit: '' },
  { id: 'SDAX',  label: 'SDAX',   targetSym: 'BOSS.DE', base: 17899.41, chgPct: 0.56, unit: '' },
  { id: 'FX',    label: 'EUR/USD',targetSym: 'DBK.DE',  base: 1.0830,   chgPct: 0.12, unit: '' },
  { id: 'GOLD',  label: 'GOLD',   targetSym: 'NDA.DE',  base: 3793.91,  chgPct: 0.65, unit: ' $' },
  { id: 'BTC',   label: 'BTC',    targetSym: 'BTC-USD', base: 43322.00, chgPct: 1.45, unit: ' €' }
];

// Vollständiger Katalog: 124 echte XETRA-Aktien (DAX 40, MDAX, TecDAX, SDAX) + US/Crypto
window.XETRA_CATALOG = [
  // --- ALLE 40 DAX-40 WERTE ---
  { symbol: 'SAP.DE',  name: 'SAP SE',                    isin: 'DE0007164600', index: 'DAX',    sector: 'Software',        price: 238.50 },
  { symbol: 'ALV.DE',  name: 'Allianz SE',                isin: 'DE0008404005', index: 'DAX',    sector: 'Versicherung',    price: 304.20 },
  { symbol: 'SIE.DE',  name: 'Siemens AG',                isin: 'DE0007236101', index: 'DAX',    sector: 'Industrie',       price: 194.80 },
  { symbol: 'DBK.DE',  name: 'Deutsche Bank AG',          isin: 'DE0005140008', index: 'DAX',    sector: 'Finanzen',        price: 17.65 },
  { symbol: 'QIA.DE',  name: 'QIAGEN N.V.',               isin: 'NL0015001WM6', index: 'DAX',    sector: 'Biotech',         price: 41.90 },
  { symbol: 'MBG.DE',  name: 'Mercedes-Benz Group AG',    isin: 'DE0007100000', index: 'DAX',    sector: 'Automobil',       price: 56.40 },
  { symbol: 'ENR.DE',  name: 'Siemens Energy AG',         isin: 'DE000ENER6Y0', index: 'DAX',    sector: 'Energie',         price: 51.80 },
  { symbol: 'BAS.DE',  name: 'BASF SE',                   isin: 'DE000BASF111', index: 'DAX',    sector: 'Chemie',          price: 44.75 },
  { symbol: 'IFX.DE',  name: 'Infineon Technologies AG',  isin: 'DE0006231004', index: 'DAX',    sector: 'Halbleiter',      price: 32.60 },
  { symbol: 'MUV2.DE', name: 'Münchener Rück',            isin: 'DE0008430026', index: 'DAX',    sector: 'Versicherung',    price: 508.00 },
  { symbol: 'AIR.DE',  name: 'Airbus SE',                 isin: 'NL0000235190', index: 'DAX',    sector: 'Luftfahrt',       price: 156.30 },
  { symbol: 'EOAN.DE', name: 'E.ON SE',                   isin: 'DE000ENAG999', index: 'DAX',    sector: 'Versorger',       price: 12.45 },
  { symbol: 'RHM.DE',  name: 'Rheinmetall AG',            isin: 'DE0007030009', index: 'DAX',    sector: 'Rüstung',         price: 634.00 },
  { symbol: 'DTE.DE',  name: 'Deutsche Telekom AG',       isin: 'DE0005557508', index: 'DAX',    sector: 'Telekom',         price: 29.85 },
  { symbol: 'HEN3.DE', name: 'Henkel AG & Co. KGaA Vz.',  isin: 'DE0006048432', index: 'DAX',    sector: 'Konsumgüter',     price: 83.40 },
  { symbol: 'FRE.DE',  name: 'Fresenius SE & Co. KGaA',   isin: 'DE0005785604', index: 'DAX',    sector: 'Medizintechnik',  price: 35.10 },
  { symbol: 'DB1.DE',  name: 'Deutsche Börse AG',         isin: 'DE0005810055', index: 'DAX',    sector: 'Finanzen',        price: 221.60 },
  { symbol: 'SHL.DE',  name: 'Siemens Healthineers AG',   isin: 'DE000SHL1006', index: 'DAX',    sector: 'Medizintechnik',  price: 52.90 },
  { symbol: 'DHL.DE',  name: 'DHL Group',                 isin: 'DE0005552004', index: 'DAX',    sector: 'Logistik',        price: 36.20 },
  { symbol: 'ADS.DE',  name: 'adidas AG',                 isin: 'DE000A1EWWW0', index: 'DAX',    sector: 'Konsumgüter',     price: 234.50 },
  { symbol: 'DTG.DE',  name: 'Daimler Truck Holding AG',  isin: 'DE000DTR0CK8', index: 'DAX',    sector: 'Automobil',       price: 38.90 },
  { symbol: 'VNA.DE',  name: 'Vonovia SE',                isin: 'DE000A1ML7J1', index: 'DAX',    sector: 'Immobilien',      price: 30.80 },
  { symbol: 'RWE.DE',  name: 'RWE AG',                    isin: 'DE0007037129', index: 'DAX',    sector: 'Versorger',       price: 31.40 },
  { symbol: 'BMW.DE',  name: 'Bayerische Motoren Werke',  isin: 'DE0005190003', index: 'DAX',    sector: 'Automobil',       price: 78.60 },
  { symbol: 'BEI.DE',  name: 'Beiersdorf AG',             isin: 'DE0005200000', index: 'DAX',    sector: 'Konsumgüter',     price: 127.80 },
  { symbol: 'BAYN.DE', name: 'Bayer AG',                  isin: 'DE000BAY0017', index: 'DAX',    sector: 'Pharma',          price: 21.35 },
  { symbol: 'SY1.DE',  name: 'Symrise AG',                isin: 'DE000SYM9999', index: 'DAX',    sector: 'Chemie',          price: 108.50 },
  { symbol: 'CBK.DE',  name: 'Commerzbank AG',            isin: 'DE000CBK1001', index: 'DAX',    sector: 'Finanzen',        price: 16.40 },
  { symbol: 'VOW3.DE', name: 'Volkswagen AG Vz.',         isin: 'DE0007664039', index: 'DAX',    sector: 'Automobil',       price: 89.20 },
  { symbol: 'HEI.DE',  name: 'Heidelberg Materials AG',   isin: 'DE0006047004', index: 'DAX',    sector: 'Bau & Werkstoffe',price: 118.40 },
  { symbol: 'FME.DE',  name: 'Fresenius Medical Care',    isin: 'DE0005785802', index: 'DAX',    sector: 'Medizintechnik',  price: 43.70 },
  { symbol: 'MTX.DE',  name: 'MTU Aero Engines AG',       isin: 'DE000A0D9PT0', index: 'DAX',    sector: 'Luftfahrt',       price: 318.00 },
  { symbol: 'MRK.DE',  name: 'Merck KGaA',                isin: 'DE0006599905', index: 'DAX',    sector: 'Pharma',          price: 148.20 },
  { symbol: 'CON.DE',  name: 'Continental AG',            isin: 'DE0005439004', index: 'DAX',    sector: 'Automobil',       price: 63.80 },
  { symbol: 'HNR1.DE', name: 'Hannover Rück SE',          isin: 'DE0008402215', index: 'DAX',    sector: 'Versicherung',    price: 254.60 },
  { symbol: 'BNR.DE',  name: 'Brenntag SE',               isin: 'DE000A1DAHH0', index: 'DAX',    sector: 'Chemie',          price: 61.20 },
  { symbol: 'G1A.DE',  name: 'GEA Group AG',              isin: 'DE0006602006', index: 'DAX',    sector: 'Industrie',       price: 48.30 },
  { symbol: 'ZAL.DE',  name: 'Zalando SE',                isin: 'DE000ZAL1111', index: 'DAX',    sector: 'E-Commerce',      price: 33.45 },
  { symbol: 'G24.DE',  name: 'Scout24 SE',                isin: 'DE000A12DM80', index: 'DAX',    sector: 'Internet',        price: 86.90 },
  { symbol: 'HOT.DE',  name: 'HOCHTIEF AG',               isin: 'DE0006070006', index: 'DAX',    sector: 'Bau & Werkstoffe',price: 129.40 },

  // --- KOMPLETTER MDAX (49 WERTE) ---
  { symbol: 'AIXA.DE', name: 'Aixtron SE',                isin: 'DE000A0WMPJ6', index: 'MDAX',   sector: 'Halbleiter',      price: 15.80 },
  { symbol: 'AT1.DE',  name: 'Aroundtown SA',             isin: 'LU1673108939', index: 'MDAX',   sector: 'Immobilien',      price: 2.95 },
  { symbol: 'NDA.DE',  name: 'Aurubis AG',                isin: 'DE0006766504', index: 'MDAX',   sector: 'Rohstoffe',       price: 78.40 },
  { symbol: 'AG1.DE',  name: 'AUTO1 Group SE',            isin: 'DE000A2LQ884', index: 'MDAX',   sector: 'E-Commerce',      price: 14.20 },
  { symbol: 'BC8.DE',  name: 'Bechtle AG',                isin: 'DE0005158703', index: 'MDAX',   sector: 'IT-Services',     price: 34.60 },
  { symbol: 'GBF.DE',  name: 'Bilfinger SE',              isin: 'DE0005909006', index: 'MDAX',   sector: 'Industrie',       price: 47.90 },
  { symbol: 'EVD.DE',  name: 'CTS Eventim AG & Co. KGaA', isin: 'DE0005470306', index: 'MDAX',   sector: 'Medien',          price: 92.50 },
  { symbol: 'DHER.DE', name: 'Delivery Hero SE',          isin: 'DE000A2E4K43', index: 'MDAX',   sector: 'E-Commerce',      price: 31.20 },
  { symbol: 'LHA.DE',  name: 'Deutsche Lufthansa AG',     isin: 'DE0008232125', index: 'MDAX',   sector: 'Luftfahrt',       price: 6.42 },
  { symbol: 'DEZ.DE',  name: 'DEUTZ AG',                  isin: 'DE0006305006', index: 'MDAX',   sector: 'Industrie',       price: 4.58 },
  { symbol: 'DWS.DE',  name: 'DWS Group GmbH & Co. KGaA', isin: 'DE000DWS1007', index: 'MDAX',   sector: 'Finanzen',        price: 40.10 },
  { symbol: 'ELG.DE',  name: 'Elmos Semiconductor SE',    isin: 'DE0005677108', index: 'MDAX',   sector: 'Halbleiter',      price: 68.30 },
  { symbol: 'EVK.DE',  name: 'Evonik Industries AG',      isin: 'DE000EVNK013', index: 'MDAX',   sector: 'Chemie',          price: 18.45 },
  { symbol: 'FTK.DE',  name: 'flatexDEGIRO AG',           isin: 'DE000FTG1111', index: 'MDAX',   sector: 'Finanzen',        price: 15.10 },
  { symbol: 'FRA.DE',  name: 'Fraport AG',                isin: 'DE0005773303', index: 'MDAX',   sector: 'Logistik',        price: 56.80 },
  { symbol: 'FNTN.DE', name: 'freenet AG',                isin: 'DE000A0Z2ZZ5', index: 'MDAX',   sector: 'Telekom',         price: 29.40 },
  { symbol: 'FPE3.DE', name: 'FUCHS SE Vz.',              isin: 'DE000A3E5D64', index: 'MDAX',   sector: 'Chemie',          price: 43.20 },
  { symbol: 'HLE.DE',  name: 'HELLA GmbH & Co. KGaA',     isin: 'DE000A13SX22', index: 'MDAX',   sector: 'Automobil',       price: 86.50 },
  { symbol: 'HAG.DE',  name: 'HENSOLDT AG',               isin: 'DE000HAG0005', index: 'MDAX',   sector: 'Rüstung',         price: 36.90 },
  { symbol: 'IOS.DE',  name: 'IONOS Group SE',            isin: 'DE000A3E00M5', index: 'MDAX',   sector: 'Internet',        price: 23.80 },
  { symbol: 'JEN.DE',  name: 'JENOPTIK AG',               isin: 'DE000A2NB601', index: 'MDAX',   sector: 'Technologie',     price: 22.90 },
  { symbol: 'SDF.DE',  name: 'K+S AG',                    isin: 'DE000KSAG888', index: 'MDAX',   sector: 'Rohstoffe',       price: 11.35 },
  { symbol: 'KGX.DE',  name: 'KION GROUP AG',             isin: 'DE000KGX8881', index: 'MDAX',   sector: 'Industrie',       price: 34.80 },
  { symbol: 'KBX.DE',  name: 'Knorr-Bremse AG',           isin: 'DE000KBX1006', index: 'MDAX',   sector: 'Industrie',       price: 73.20 },
  { symbol: 'KRN.DE',  name: 'Krones AG',                 isin: 'DE0006335003', index: 'MDAX',   sector: 'Industrie',       price: 121.60 },
  { symbol: 'LXS.DE',  name: 'LANXESS AG',                isin: 'DE0005470405', index: 'MDAX',   sector: 'Chemie',          price: 24.90 },
  { symbol: 'LEG.DE',  name: 'LEG Immobilien SE',         isin: 'DE000LEG1110', index: 'MDAX',   sector: 'Immobilien',      price: 83.70 },
  { symbol: 'NEM.DE',  name: 'Nemetschek SE',             isin: 'DE0006452907', index: 'MDAX',   sector: 'Software',        price: 98.40 },
  { symbol: 'NDX1.DE', name: 'Nordex SE',                 isin: 'DE000A0D6554', index: 'MDAX',   sector: 'Energie',         price: 12.15 },
  { symbol: 'P911.DE', name: 'Dr. Ing. h.c. F. Porsche AG',isin: 'DE000PAG9113', index: 'MDAX',   sector: 'Automobil',       price: 61.50 },
  { symbol: 'PAH3.DE', name: 'Porsche Automobil Holding', isin: 'DE000PAH0038', index: 'MDAX',   sector: 'Automobil',       price: 36.40 },
  { symbol: 'PUM.DE',  name: 'PUMA SE',                   isin: 'DE0006969603', index: 'MDAX',   sector: 'Konsumgüter',     price: 44.80 },
  { symbol: 'RAA.DE',  name: 'RATIONAL AG',               isin: 'DE0007010803', index: 'MDAX',   sector: 'Industrie',       price: 842.00 },
  { symbol: 'R3NK.DE', name: 'RENK Group AG',             isin: 'DE000RENK730', index: 'MDAX',   sector: 'Rüstung',         price: 21.40 },
  { symbol: 'RRTL.DE', name: 'RTL Group',                 isin: 'LU0061462528', index: 'MDAX',   sector: 'Medien',          price: 27.60 },
  { symbol: 'SZG.DE',  name: 'Salzgitter AG',             isin: 'DE0006202005', index: 'MDAX',   sector: 'Rohstoffe',       price: 16.90 },
  { symbol: 'SRT3.DE', name: 'Sartorius AG Vz.',          isin: 'DE0007165631', index: 'MDAX',   sector: 'Biotech',         price: 224.00 },
  { symbol: 'SHA0.DE', name: 'Schaeffler AG',             isin: 'DE000SHA0019', index: 'MDAX',   sector: 'Automobil',       price: 4.65 },
  { symbol: 'WAF.DE',  name: 'Siltronic AG',              isin: 'DE000WAF3001', index: 'MDAX',   sector: 'Halbleiter',      price: 49.20 },
  { symbol: 'SAX.DE',  name: 'Ströer SE & Co. KGaA',      isin: 'DE0007493991', index: 'MDAX',   sector: 'Medien',          price: 51.30 },
  { symbol: 'SMHN.DE', name: 'SUSS MicroTec SE',          isin: 'DE000A1K0235', index: 'MDAX',   sector: 'Halbleiter',      price: 48.70 },
  { symbol: 'TEG.DE',  name: 'TAG Immobilien AG',         isin: 'DE0008303504', index: 'MDAX',   sector: 'Immobilien',      price: 15.10 },
  { symbol: 'TLX.DE',  name: 'Talanx AG',                 isin: 'DE000TLX1005', index: 'MDAX',   sector: 'Versicherung',    price: 81.90 },
  { symbol: 'TKA.DE',  name: 'thyssenkrupp AG',           isin: 'DE0007500001', index: 'MDAX',   sector: 'Industrie',       price: 4.18 },
  { symbol: 'TKMS.DE', name: 'TKMS Marine Systems',       isin: 'DE000TKMS001', index: 'MDAX',   sector: 'Rüstung',         price: 28.50 },
  { symbol: '8TRA.DE', name: 'TRATON SE',                 isin: 'DE000TRAT0N7', index: 'MDAX',   sector: 'Automobil',       price: 29.70 },
  { symbol: 'TUI1.DE', name: 'TUI AG',                    isin: 'DE000TUAG505', index: 'MDAX',   sector: 'Touristik',       price: 7.85 },
  { symbol: 'UTDI.DE', name: 'United Internet AG',        isin: 'DE0005089031', index: 'MDAX',   sector: 'Telekom',         price: 17.30 },
  { symbol: 'WCH.DE',  name: 'Wacker Chemie AG',          isin: 'DE000WCH8881', index: 'MDAX',   sector: 'Chemie',          price: 76.40 },

  // --- TECDAX & SDAX TOP-WERTE (25 WERTE) ---
  { symbol: 'OHB.DE',  name: 'OHB SE',                    isin: 'DE0005936124', index: 'TecDAX', sector: 'Luftfahrt',       price: 44.20 },
  { symbol: 'S92.DE',  name: 'SMA Solar Technology AG',   isin: 'DE000A0DJ6J9', index: 'TecDAX', sector: 'Energie',         price: 14.90 },
  { symbol: 'TMV.DE',  name: 'TeamViewer SE',             isin: 'DE000A2YN900', index: 'TecDAX', sector: 'Software',        price: 11.40 },
  { symbol: 'AFX.DE',  name: 'Carl Zeiss Meditec AG',     isin: 'DE0005313704', index: 'TecDAX', sector: 'Medizintechnik',  price: 58.60 },
  { symbol: 'EVT.DE',  name: 'Evotec SE',                 isin: 'DE0005664809', index: 'TecDAX', sector: 'Biotech',         price: 8.75 },
  { symbol: 'AOF.DE',  name: 'ATOSS Software SE',         isin: 'DE0005104400', index: 'TecDAX', sector: 'Software',        price: 118.20 },
  { symbol: 'COK.DE',  name: 'CANCOM SE',                 isin: 'DE0005419105', index: 'TecDAX', sector: 'IT-Services',     price: 24.80 },
  { symbol: 'KTN.DE',  name: 'Kontron AG',                isin: 'AT0000A0E9W5', index: 'TecDAX', sector: 'Technologie',     price: 18.60 },
  { symbol: 'O2D.DE',  name: 'Telefónica Deutschland',    isin: 'DE000A1J5RX9', index: 'TecDAX', sector: 'Telekom',         price: 2.34 },
  { symbol: 'PFV.DE',  name: 'Pfeiffer Vacuum Technology',isin: 'DE0006916604', index: 'TecDAX', sector: 'Industrie',       price: 154.00 },
  { symbol: 'FIE.DE',  name: 'Fielmann Group AG',         isin: 'DE0005772206', index: 'SDAX',   sector: 'Konsumgüter',     price: 42.90 },
  { symbol: 'JUN3.DE', name: 'Jungheinrich AG Vz.',       isin: 'DE0006219934', index: 'SDAX',   sector: 'Industrie',       price: 27.40 },
  { symbol: 'ACT.DE',  name: 'Alzchem Group AG',          isin: 'DE000A2YNT30', index: 'SDAX',   sector: 'Chemie',          price: 58.90 },
  { symbol: 'DRW3.DE', name: 'Drägerwerk AG & Co. KGaA',  isin: 'DE0005550636', index: 'SDAX',   sector: 'Medizintechnik',  price: 47.60 },
  { symbol: 'DUE.DE',  name: 'Dürr AG',                   isin: 'DE0005565204', index: 'SDAX',   sector: 'Industrie',       price: 21.80 },
  { symbol: 'KWS.DE',  name: 'KWS SAAT SE & Co. KGaA',    isin: 'DE0007074007', index: 'SDAX',   sector: 'Agrar & Chemie',  price: 59.30 },
  { symbol: 'HYQ.DE',  name: 'Hypoport SE',               isin: 'DE0005493365', index: 'SDAX',   sector: 'Finanzen',        price: 214.00 },
  { symbol: 'BOSS.DE', name: 'HUGO BOSS AG',              isin: 'DE000A1PHFF7', index: 'SDAX',   sector: 'Konsumgüter',     price: 41.50 },
  { symbol: 'GLJ.DE',  name: 'Grenke AG',                 isin: 'DE000A161N30', index: 'SDAX',   sector: 'Finanzen',        price: 19.20 },
  { symbol: 'BSL.DE',  name: 'Basler AG',                 isin: 'DE0005102008', index: 'SDAX',   sector: 'Technologie',     price: 9.85 },
  { symbol: 'ECV.DE',  name: 'Encavis AG',                isin: 'DE0006095003', index: 'SDAX',   sector: 'Energie',         price: 17.45 },
  { symbol: 'EIN3.DE', name: 'Einhell Germany AG Vz.',    isin: 'DE0005654933', index: 'SDAX',   sector: 'Konsumgüter',     price: 64.20 },
  { symbol: 'GFT.DE',  name: 'GFT Technologies SE',       isin: 'DE0005800601', index: 'SDAX',   sector: 'IT-Services',     price: 23.10 },
  { symbol: 'INH.DE',  name: 'INDUS Holding AG',          isin: 'DE0006200108', index: 'SDAX',   sector: 'Industrie',       price: 22.40 },
  { symbol: 'SGL.DE',  name: 'SGL Carbon SE',             isin: 'DE0007235301', index: 'SDAX',   sector: 'Rohstoffe',       price: 4.92 },

  // --- INTERNATIONALE & KRYPTO-KLASSIKER (10 WERTE) ---
  { symbol: 'NVDA',    name: 'NVIDIA Corporation',        isin: 'US67066G1040', index: 'GLOBAL', sector: 'Halbleiter',      price: 138.40 },
  { symbol: 'AAPL',    name: 'Apple Inc.',                isin: 'US0378331005', index: 'GLOBAL', sector: 'Technologie',     price: 244.60 },
  { symbol: 'MSFT',    name: 'Microsoft Corporation',     isin: 'US5949181045', index: 'GLOBAL', sector: 'Software',        price: 446.20 },
  { symbol: 'TSLA',    name: 'Tesla Inc.',                isin: 'US88160R1014', index: 'GLOBAL', sector: 'Automobil',       price: 392.80 },
  { symbol: 'AMZN',    name: 'Amazon.com Inc.',           isin: 'US0231351067', index: 'GLOBAL', sector: 'E-Commerce',      price: 228.50 },
  { symbol: 'META',    name: 'Meta Platforms Inc.',       isin: 'US30303M1027', index: 'GLOBAL', sector: 'Internet',        price: 621.00 },
  { symbol: 'GOOGL',   name: 'Alphabet Inc.',             isin: 'US02079K3059', index: 'GLOBAL', sector: 'Internet',        price: 188.90 },
  { symbol: 'AMD',     name: 'Advanced Micro Devices',    isin: 'US0079031078', index: 'GLOBAL', sector: 'Halbleiter',      price: 141.20 },
  { symbol: 'BTC-USD', name: 'Bitcoin Spot',              isin: 'CRYPTO-BTC',   index: 'GLOBAL', sector: 'Krypto',          price: 94250.00 },
  { symbol: 'ETH-USD', name: 'Ethereum Spot',             isin: 'CRYPTO-ETH',   index: 'GLOBAL', sector: 'Krypto',          price: 3380.00 }
];

window.TF_CONFIG = {
  '1m':  { interval: '1m',  range: '1d',  sec: 60 },
  '5m':  { interval: '5m',  range: '5d',  sec: 300 },
  '15m': { interval: '15m', range: '5d',  sec: 900 },
  '1h':  { interval: '60m', range: '1mo', sec: 3600 },
  '4h':  { interval: '60m', range: '3mo', sec: 14400 },
  '1D':  { interval: '1d',  range: '1y',  sec: 86400 },
  '1W':  { interval: '1wk', range: '2y',  sec: 604800 }
};

window.CORS_PROXIES = [
  (u) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`,
  (u) => `https://corsproxy.io/?${encodeURIComponent(u)}`
];

window.ACHIEVEMENTS = [
  { id: 'first_trade',   title: 'Erster XETRA-Trade',      desc: 'Platziere deine erste Order am Markt.', xp: 150, icon: '🎯' },
  { id: 'dax_trader',    title: 'DAX-40-Spezialist',       desc: 'Handle mindestens 3 verschiedene DAX-40-Aktien.', xp: 250, icon: '🇩🇪' },
  { id: 'mdax_hunter',   title: 'MDAX-Entdecker',          desc: 'Eröffne einen Trade in einem MDAX-Wert.', xp: 200, icon: '🔎' },
  { id: 'high_lev',      title: 'Hebel-Virtuose (10x+)',   desc: 'Nutze einen Hebel von mindestens 10x.', xp: 300, icon: '⚡' },
  { id: 'short_win',     title: 'Leerverkaufs-Profi',      desc: 'Schließe einen Short-Trade mit Gewinn.', xp: 300, icon: '🐻' },
  { id: 'risk_mgr',      title: 'Risikomanager',           desc: 'Setze gleichzeitig Take-Profit und Stop-Loss.', xp: 200, icon: '🛡️' },
  { id: 'multi_chart',   title: 'Multi-Monitor Setup',     desc: 'Nutze den 2x oder 4x Split-Screen-Modus.', xp: 150, icon: '🖥️' },
  { id: 'portfolio_5',   title: 'Breit gestreut',          desc: 'Halte 5 offene Positionen gleichzeitig.', xp: 350, icon: '📊' },
  { id: 'green_streak',  title: '3er Gewinnserie',         desc: 'Schließe 3 Trades in Folge im Plus.', xp: 400, icon: '🔥' },
  { id: 'profit_10k',    title: '+10.000 € Netto-Profit',  desc: 'Steigere dein Kapital auf 110.000 €.', xp: 500, icon: '💰' },
  { id: 'profit_50k',    title: '+50.000 € Markt-Meister', desc: 'Steigere dein Kapital auf 150.000 €.', xp: 1000, icon: '💎' },
  { id: 'quarter_mil',   title: 'XETRA-Legende (250k €)',  desc: 'Erreiche 250.000 € Gesamtkapital.', xp: 2000, icon: '👑' }
];

window.SECTOR_NEWS_TEMPLATES = [
  { sector: 'Rüstung',        sym: 'RHM.DE',  text: 'WHALE ALERT: Großorder über 4,2 Mio. € in RHM.DE & HAG.DE – Verteidigungssektor zieht an!', impact: 0.0045 },
  { sector: 'Software',       sym: 'SAP.DE',  text: 'XETRA WIRE: SAP.DE meldet starkes Cloud-Backlog-Wachstum – KI-Nachfrage treibt Tech-Werte.', impact: 0.0035 },
  { sector: 'Automobil',      sym: 'MBG.DE',  text: 'MARKT-FLASH: Europäische Autobauer reagieren volatil auf neue Export- und Absatzzahlen.', impact: -0.003 },
  { sector: 'Halbleiter',     sym: 'IFX.DE',  text: 'CHIP-RALLY: Infineon, Aixtron & SUSS MicroTec profitieren von steigenden Wafer-Investitionen.', impact: 0.004 },
  { sector: 'Finanzen',       sym: 'DBK.DE',  text: 'EZB-IMPULS: Zinsausblick stützt Deutsche Bank, Commerzbank & Allianz auf XETRA.', impact: 0.003 },
  { sector: 'Industrie',      sym: 'SIE.DE',  text: 'AUFTRAGSEINGANG: Deutscher Maschinenbau & Siemens verzeichnen solide Export-Impulse.', impact: 0.0028 },
  { sector: 'Medizintechnik', sym: 'SHL.DE',  text: 'HEALTHCARE: Institutionelle Umschichtungen in Siemens Healthineers & Sartorius.', impact: 0.0025 },
  { sector: 'Immobilien',     sym: 'VNA.DE',  text: 'IMMOBILIEN-SEKTOR: Sinkende Renditen bei Bundesanleihen beflügeln Vonovia & LEG.', impact: 0.0035 }
];

window.RANK_TITLES = [
  'XETRA Rookie',
  'Parkett-Händler',
  'Chart-Analyst',
  'Momentum-Profi',
  'DAX-Stratege',
  'Hedgefonds-Manager',
  'XETRA-Legende'
];
