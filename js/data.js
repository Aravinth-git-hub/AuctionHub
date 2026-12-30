/**
 * AuctionHub - Initial Seed Data
 * Rich, realistic dataset spanning all 6 categories, 14 auctions,
 * 5 demo users, bids, watchlists, auto-bid rules, and settlement records.
 */

import { ARTWORKS, FLAGSHIP_IMAGES } from './artworks.js';

const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;

export function createSeedState() {
  const now = Date.now();

  const categories = [
    {
      id: 'cat-art',
      name: 'Art & Collectibles',
      description: 'Fine paintings, limited sculptures, contemporary prints, and signed collectibles.',
      icon: 'palette',
      createdAt: new Date(now - 90 * DAY).toISOString(),
    },
    {
      id: 'cat-electronics',
      name: 'Electronics',
      description: 'Precision cameras, hi-fi audio equipment, studio synthesizers, and flagship hardware.',
      icon: 'cpu',
      createdAt: new Date(now - 85 * DAY).toISOString(),
    },
    {
      id: 'cat-antiques',
      name: 'Antiques',
      description: 'Authenticated clocks, cartography, heritage furniture, and rare historical artifacts.',
      icon: 'landmark',
      createdAt: new Date(now - 80 * DAY).toISOString(),
    },
    {
      id: 'cat-vehicles',
      name: 'Vehicles',
      description: 'Collector grand tourers, restored classics, and bespoke electric mobility.',
      icon: 'car',
      createdAt: new Date(now - 75 * DAY).toISOString(),
    },
    {
      id: 'cat-jewelry',
      name: 'Jewelry',
      description: 'Mechanical horology, investment gemstones, goldsmith pieces, and fine pearls.',
      icon: 'gem',
      createdAt: new Date(now - 70 * DAY).toISOString(),
    },
    {
      id: 'cat-realestate',
      name: 'Real Estate',
      description: 'Architectural residences, urban lofts, coastal estates, and commercial parcels.',
      icon: 'building-2',
      createdAt: new Date(now - 65 * DAY).toISOString(),
    },
  ];

  // Demo-only credentials — strictly frontend simulation
  const users = [
    {
      id: 'usr-admin',
      name: 'Elena Rostova',
      email: 'admin@auctionhub.demo',
      password: 'admin123',
      role: 'admin',
      title: 'Platform Administrator',
      joinedAt: new Date(now - 120 * DAY).toISOString(),
    },
    {
      id: 'usr-maya',
      name: 'Maya Patel',
      email: 'maya@auctionhub.demo',
      password: 'demo123',
      role: 'user',
      title: 'Verified Collector',
      joinedAt: new Date(now - 64 * DAY).toISOString(),
    },
    {
      id: 'usr-arjun',
      name: 'Arjun Menon',
      email: 'arjun@auctionhub.demo',
      password: 'demo123',
      role: 'user',
      title: 'Estate Buyer',
      joinedAt: new Date(now - 48 * DAY).toISOString(),
    },
    {
      id: 'usr-clara',
      name: 'Clara Lindqvist',
      email: 'clara@auctionhub.demo',
      password: 'demo123',
      role: 'user',
      title: 'Gallery Curator',
      joinedAt: new Date(now - 35 * DAY).toISOString(),
    },
    {
      id: 'usr-david',
      name: 'David Okafor',
      email: 'david@auctionhub.demo',
      password: 'demo123',
      role: 'user',
      title: 'Horology Enthusiast',
      joinedAt: new Date(now - 21 * DAY).toISOString(),
    },
  ];

  const auctions = [
    {
      id: 'AUC-1001',
      title: 'Obsidian & Gold Leaf Abstract Canvas',
      description: 'Large-format 48×60 in. contemporary oil and 24k gold leaf impasto painting on museum-grade Belgian linen. Signed on verso with certificate of authenticity from Meridian Gallery.',
      categoryId: 'cat-art',
      sellerId: 'usr-clara',
      images: [FLAGSHIP_IMAGES.artPainting, ARTWORKS.bronzeSculpture],
      startingPrice: 4200,
      minIncrement: 250,
      reservePrice: 5500,
      currentHighestBid: 6450,
      startTime: new Date(now - 3 * DAY).toISOString(),
      endTime: new Date(now + 2 * DAY + 5 * HOUR).toISOString(),
      manualStatus: null,
      createdAt: new Date(now - 4 * DAY).toISOString(),
    },
    {
      id: 'AUC-1002',
      title: 'Classic Brass-Dial Rangefinder Camera',
      description: 'Restored 1966 mechanical 35mm rangefinder camera featuring brass-accented shutter dials, 50mm f/1.4 summilux-class optical lens, and CLA service receipt completed in 2026.',
      categoryId: 'cat-electronics',
      sellerId: 'usr-arjun',
      images: [FLAGSHIP_IMAGES.camera],
      startingPrice: 1800,
      minIncrement: 100,
      reservePrice: 2400,
      currentHighestBid: 2650,
      startTime: new Date(now - 2 * DAY).toISOString(),
      endTime: new Date(now + 6 * HOUR + 42 * 60 * 1000).toISOString(),
      manualStatus: null,
      createdAt: new Date(now - 3 * DAY).toISOString(),
    },
    {
      id: 'AUC-1003',
      title: 'Victorian Walnut & Brass Mantel Clock',
      description: 'Authentic 1884 English twin-chime mantel clock encased in hand-carved walnut with ormolu brass filigree, enameled Roman dial, and original winding key in full working order.',
      categoryId: 'cat-antiques',
      sellerId: 'usr-admin',
      images: [FLAGSHIP_IMAGES.clock],
      startingPrice: 1500,
      minIncrement: 100,
      reservePrice: null,
      currentHighestBid: 2300,
      startTime: new Date(now - 5 * DAY).toISOString(),
      endTime: new Date(now + 1 * DAY + 11 * HOUR).toISOString(),
      manualStatus: null,
      createdAt: new Date(now - 6 * DAY).toISOString(),
    },
    {
      id: 'AUC-1004',
      title: '1968 Silver Grand Touring Coupe',
      description: 'Numbers-matching European grand touring coupe finished in Argento Metallic over oxblood leather. Bare-metal concours restoration completed in 2024 with complete build dossier.',
      categoryId: 'cat-vehicles',
      sellerId: 'usr-admin',
      images: [FLAGSHIP_IMAGES.coupe],
      startingPrice: 82000,
      minIncrement: 2500,
      reservePrice: 95000,
      currentHighestBid: 98500,
      startTime: new Date(now - 4 * DAY).toISOString(),
      endTime: new Date(now + 3 * DAY + 9 * HOUR).toISOString(),
      manualStatus: null,
      createdAt: new Date(now - 5 * DAY).toISOString(),
    },
    {
      id: 'AUC-1005',
      title: 'Rose-Gold Mechanical Chronograph Watch',
      description: 'Limited-series 18k rose-gold dress chronograph with deep midnight sunray dial, column-wheel manual caliber, sapphire exhibition caseback, and hand-stitched alligator strap.',
      categoryId: 'cat-jewelry',
      sellerId: 'usr-david',
      images: [FLAGSHIP_IMAGES.chronograph, ARTWORKS.sapphireRing],
      startingPrice: 9500,
      minIncrement: 500,
      reservePrice: 12000,
      currentHighestBid: 13500,
      startTime: new Date(now - 1 * DAY).toISOString(),
      endTime: new Date(now + 14 * HOUR + 20 * 60 * 1000).toISOString(),
      manualStatus: null,
      createdAt: new Date(now - 2 * DAY).toISOString(),
    },
    {
      id: 'AUC-1006',
      title: 'Cliffside Glass Villa & Infinity Terrace',
      description: 'Architectural 4-bedroom Mediterranean residence cantilevered above the coast. Includes 420 m² living space, infinity lap pool, solar microgrid, and private terraced garden.',
      categoryId: 'cat-realestate',
      sellerId: 'usr-admin',
      images: [FLAGSHIP_IMAGES.villa, ARTWORKS.urbanLoft],
      startingPrice: 450000,
      minIncrement: 10000,
      reservePrice: 520000,
      currentHighestBid: 540000,
      startTime: new Date(now - 6 * DAY).toISOString(),
      endTime: new Date(now + 5 * DAY + 3 * HOUR).toISOString(),
      manualStatus: null,
      createdAt: new Date(now - 8 * DAY).toISOString(),
    },
    {
      id: 'AUC-1007',
      title: 'Cast Bronze Equilibrium Sculpture',
      description: 'Numbered edition 3 of 10 architectural bronze sculpture finished with hand-rubbed plum-oxide patina. Supplied with custom matte-charcoal gallery plinth.',
      categoryId: 'cat-art',
      sellerId: 'usr-clara',
      images: [ARTWORKS.bronzeSculpture],
      startingPrice: 2400,
      minIncrement: 150,
      reservePrice: null,
      currentHighestBid: 0,
      startTime: new Date(now + 1 * DAY + 6 * HOUR).toISOString(),
      endTime: new Date(now + 8 * DAY).toISOString(),
      manualStatus: null,
      createdAt: new Date(now - 1 * DAY).toISOString(),
    },
    {
      id: 'AUC-1008',
      title: 'Reference Direct-Drive Vinyl Turntable',
      description: 'Studio-grade high-torque direct-drive turntable housed in machined aluminum chassis. Includes calibrated tonearm, moving-coil cartridge, and acoustic isolation feet.',
      categoryId: 'cat-electronics',
      sellerId: 'usr-maya',
      images: [ARTWORKS.audioTurntable],
      startingPrice: 1200,
      minIncrement: 75,
      reservePrice: 1500,
      currentHighestBid: 1725,
      startTime: new Date(now - 10 * DAY).toISOString(),
      endTime: new Date(now - 1 * DAY).toISOString(),
      manualStatus: null,
      createdAt: new Date(now - 12 * DAY).toISOString(),
    },
    {
      id: 'AUC-1009',
      title: '1892 Brass Meridian Celestial Globe',
      description: 'Rare library-scale celestial globe displaying engraved constellations on aged parchment gores, mounted within a calibrated brass meridian arc and turned walnut stand.',
      categoryId: 'cat-antiques',
      sellerId: 'usr-arjun',
      images: [ARTWORKS.antiqueGlobe],
      startingPrice: 2800,
      minIncrement: 200,
      reservePrice: 3200,
      currentHighestBid: 4200,
      startTime: new Date(now - 18 * DAY).toISOString(),
      endTime: new Date(now - 9 * DAY).toISOString(),
      manualStatus: 'Sold',
      createdAt: new Date(now - 20 * DAY).toISOString(),
    },
    {
      id: 'AUC-1010',
      title: 'Carbon Frame Commuter Electric Bicycle',
      description: 'Lightweight belt-drive urban e-bike with integrated 540Wh frame battery, hydraulic disc brakes, automatic torque sensor, and only 140 demonstration kilometers.',
      categoryId: 'cat-vehicles',
      sellerId: 'usr-david',
      images: [ARTWORKS.electricBike],
      startingPrice: 2200,
      minIncrement: 100,
      reservePrice: null,
      currentHighestBid: 0,
      startTime: new Date(now + 2 * DAY + 4 * HOUR).toISOString(),
      endTime: new Date(now + 7 * DAY).toISOString(),
      manualStatus: null,
      createdAt: new Date(now - 2 * DAY).toISOString(),
    },
    {
      id: 'AUC-1011',
      title: 'Ceylon Sapphire & Platinum Solitaire Ring',
      description: 'GIA-certified 2.45 ct unheated cornflower blue sapphire flanked by tapered baguette diamonds in handcrafted 950 platinum cathedral mounting.',
      categoryId: 'cat-jewelry',
      sellerId: 'usr-clara',
      images: [ARTWORKS.sapphireRing],
      startingPrice: 6800,
      minIncrement: 300,
      reservePrice: 7800,
      currentHighestBid: 8900,
      startTime: new Date(now - 22 * DAY).toISOString(),
      endTime: new Date(now - 12 * DAY).toISOString(),
      manualStatus: 'Sold',
      createdAt: new Date(now - 24 * DAY).toISOString(),
    },
    {
      id: 'AUC-1012',
      title: 'Heritage Warehouse Studio Loft',
      description: 'Sun-drenched 190 m² converted corner loft featuring 4.5 m steel-mullioned windows, exposed timber beams, radiant heated concrete floors, and deeded courtyard parking.',
      categoryId: 'cat-realestate',
      sellerId: 'usr-maya',
      images: [ARTWORKS.urbanLoft],
      startingPrice: 280000,
      minIncrement: 5000,
      reservePrice: 310000,
      currentHighestBid: 325000,
      startTime: new Date(now - 38 * DAY).toISOString(),
      endTime: new Date(now - 26 * DAY).toISOString(),
      manualStatus: 'Sold',
      createdAt: new Date(now - 42 * DAY).toISOString(),
    },
    {
      id: 'AUC-1013',
      title: 'Analog 8-Voice Polyphonic Synthesizer',
      description: 'Flagship walnut-cheeked analog synthesizer with dual VCOs per voice, discrete ladder filter, onboard oscilloscope readout, and flight case included.',
      categoryId: 'cat-electronics',
      sellerId: 'usr-david',
      images: [ARTWORKS.vintageSynthesizer],
      startingPrice: 3100,
      minIncrement: 150,
      reservePrice: 3600,
      currentHighestBid: 3850,
      startTime: new Date(now - 14 * DAY).toISOString(),
      endTime: new Date(now - 2 * DAY).toISOString(),
      manualStatus: null,
      createdAt: new Date(now - 16 * DAY).toISOString(),
    },
    {
      id: 'AUC-1014',
      title: 'South Sea Baroque Pearl Strand',
      description: 'Matched 18-inch necklace of 13–15 mm high-luster South Sea pearls finished with an 18k yellow-gold diamond-accented clasp. Withdrawn pending reappraisal.',
      categoryId: 'cat-jewelry',
      sellerId: 'usr-arjun',
      images: [ARTWORKS.pearlNecklace],
      startingPrice: 3400,
      minIncrement: 200,
      reservePrice: null,
      currentHighestBid: 3600,
      startTime: new Date(now - 15 * DAY).toISOString(),
      endTime: new Date(now - 10 * DAY).toISOString(),
      manualStatus: 'Cancelled',
      createdAt: new Date(now - 18 * DAY).toISOString(),
    },
  ];

  const bids = [
    // AUC-1001
    { id: 'BID-2001', auctionId: 'AUC-1001', userId: 'usr-arjun', amount: 4450, timestamp: new Date(now - 2 * DAY - 12 * HOUR).toISOString(), status: 'Outbid', isAutoBid: false },
    { id: 'BID-2002', auctionId: 'AUC-1001', userId: 'usr-maya', amount: 5200, timestamp: new Date(now - 1 * DAY - 18 * HOUR).toISOString(), status: 'Outbid', isAutoBid: false },
    { id: 'BID-2003', auctionId: 'AUC-1001', userId: 'usr-david', amount: 5950, timestamp: new Date(now - 19 * HOUR).toISOString(), status: 'Outbid', isAutoBid: false },
    { id: 'BID-2004', auctionId: 'AUC-1001', userId: 'usr-maya', amount: 6450, timestamp: new Date(now - 5 * HOUR).toISOString(), status: 'Winning', isAutoBid: false },

    // AUC-1002
    { id: 'BID-2005', auctionId: 'AUC-1002', userId: 'usr-maya', amount: 1900, timestamp: new Date(now - 36 * HOUR).toISOString(), status: 'Outbid', isAutoBid: false },
    { id: 'BID-2006', auctionId: 'AUC-1002', userId: 'usr-clara', amount: 2250, timestamp: new Date(now - 20 * HOUR).toISOString(), status: 'Outbid', isAutoBid: false },
    { id: 'BID-2007', auctionId: 'AUC-1002', userId: 'usr-david', amount: 2650, timestamp: new Date(now - 3 * HOUR).toISOString(), status: 'Winning', isAutoBid: false },

    // AUC-1003
    { id: 'BID-2008', auctionId: 'AUC-1003', userId: 'usr-david', amount: 1700, timestamp: new Date(now - 4 * DAY).toISOString(), status: 'Outbid', isAutoBid: false },
    { id: 'BID-2009', auctionId: 'AUC-1003', userId: 'usr-clara', amount: 2000, timestamp: new Date(now - 2 * DAY).toISOString(), status: 'Outbid', isAutoBid: false },
    { id: 'BID-2010', auctionId: 'AUC-1003', userId: 'usr-arjun', amount: 2300, timestamp: new Date(now - 14 * HOUR).toISOString(), status: 'Winning', isAutoBid: false },

    // AUC-1004
    { id: 'BID-2011', auctionId: 'AUC-1004', userId: 'usr-arjun', amount: 84500, timestamp: new Date(now - 3 * DAY).toISOString(), status: 'Outbid', isAutoBid: false },
    { id: 'BID-2012', auctionId: 'AUC-1004', userId: 'usr-maya', amount: 91000, timestamp: new Date(now - 2 * DAY).toISOString(), status: 'Outbid', isAutoBid: false },
    { id: 'BID-2013', auctionId: 'AUC-1004', userId: 'usr-arjun', amount: 98500, timestamp: new Date(now - 8 * HOUR).toISOString(), status: 'Winning', isAutoBid: false },

    // AUC-1005
    { id: 'BID-2014', auctionId: 'AUC-1005', userId: 'usr-clara', amount: 10500, timestamp: new Date(now - 22 * HOUR).toISOString(), status: 'Outbid', isAutoBid: false },
    { id: 'BID-2015', auctionId: 'AUC-1005', userId: 'usr-maya', amount: 12000, timestamp: new Date(now - 15 * HOUR).toISOString(), status: 'Outbid', isAutoBid: false },
    { id: 'BID-2016', auctionId: 'AUC-1005', userId: 'usr-arjun', amount: 13500, timestamp: new Date(now - 2 * HOUR).toISOString(), status: 'Winning', isAutoBid: false },

    // AUC-1006
    { id: 'BID-2017', auctionId: 'AUC-1006', userId: 'usr-clara', amount: 470000, timestamp: new Date(now - 4 * DAY).toISOString(), status: 'Outbid', isAutoBid: false },
    { id: 'BID-2018', auctionId: 'AUC-1006', userId: 'usr-david', amount: 510000, timestamp: new Date(now - 2 * DAY).toISOString(), status: 'Outbid', isAutoBid: false },
    { id: 'BID-2019', auctionId: 'AUC-1006', userId: 'usr-maya', amount: 540000, timestamp: new Date(now - 10 * HOUR).toISOString(), status: 'Winning', isAutoBid: false },

    // AUC-1008 (Closed - awaiting winner declaration)
    { id: 'BID-2020', auctionId: 'AUC-1008', userId: 'usr-clara', amount: 1350, timestamp: new Date(now - 7 * DAY).toISOString(), status: 'Outbid', isAutoBid: false },
    { id: 'BID-2021', auctionId: 'AUC-1008', userId: 'usr-arjun', amount: 1500, timestamp: new Date(now - 4 * DAY).toISOString(), status: 'Outbid', isAutoBid: false },
    { id: 'BID-2022', auctionId: 'AUC-1008', userId: 'usr-david', amount: 1725, timestamp: new Date(now - 2 * DAY).toISOString(), status: 'Winning', isAutoBid: false },

    // AUC-1009 (Sold)
    { id: 'BID-2023', auctionId: 'AUC-1009', userId: 'usr-david', amount: 3400, timestamp: new Date(now - 14 * DAY).toISOString(), status: 'Lost', isAutoBid: false },
    { id: 'BID-2024', auctionId: 'AUC-1009', userId: 'usr-maya', amount: 4200, timestamp: new Date(now - 10 * DAY).toISOString(), status: 'Won', isAutoBid: false },

    // AUC-1011 (Sold)
    { id: 'BID-2025', auctionId: 'AUC-1011', userId: 'usr-arjun', amount: 7400, timestamp: new Date(now - 18 * DAY).toISOString(), status: 'Lost', isAutoBid: false },
    { id: 'BID-2026', auctionId: 'AUC-1011', userId: 'usr-maya', amount: 8900, timestamp: new Date(now - 13 * DAY).toISOString(), status: 'Won', isAutoBid: false },

    // AUC-1012 (Sold)
    { id: 'BID-2027', auctionId: 'AUC-1012', userId: 'usr-david', amount: 300000, timestamp: new Date(now - 31 * DAY).toISOString(), status: 'Lost', isAutoBid: false },
    { id: 'BID-2028', auctionId: 'AUC-1012', userId: 'usr-arjun', amount: 325000, timestamp: new Date(now - 27 * DAY).toISOString(), status: 'Won', isAutoBid: false },

    // AUC-1013 (Closed - awaiting winner declaration)
    { id: 'BID-2029', auctionId: 'AUC-1013', userId: 'usr-clara', amount: 3400, timestamp: new Date(now - 9 * DAY).toISOString(), status: 'Outbid', isAutoBid: false },
    { id: 'BID-2030', auctionId: 'AUC-1013', userId: 'usr-maya', amount: 3850, timestamp: new Date(now - 3 * DAY).toISOString(), status: 'Winning', isAutoBid: false },

    // AUC-1014 (Cancelled)
    { id: 'BID-2031', auctionId: 'AUC-1014', userId: 'usr-clara', amount: 3600, timestamp: new Date(now - 13 * DAY).toISOString(), status: 'Placed', isAutoBid: false },
  ];

  // Keyed by userId -> array of auctionIds
  const watchlists = {
    'usr-maya': ['AUC-1002', 'AUC-1004', 'AUC-1005', 'AUC-1007'],
    'usr-admin': ['AUC-1001', 'AUC-1004', 'AUC-1006'],
    'usr-arjun': ['AUC-1001', 'AUC-1005'],
  };

  // Simulated auto-bid proxy rules
  const autoBids = [
    {
      id: 'AUTO-3001',
      auctionId: 'AUC-1001',
      userId: 'usr-maya',
      maxAmount: 7200,
      increment: 250,
      active: true,
      createdAt: new Date(now - 5 * HOUR).toISOString(),
    },
  ];

  const settlements = [
    {
      id: 'SET-5001',
      auctionId: 'AUC-1009',
      winnerId: 'usr-maya',
      winningBid: 4200,
      declaredAt: new Date(now - 8 * DAY).toISOString(),
      paymentStatus: 'Payment Completed',
      deliveryStatus: 'Delivered',
      updatedAt: new Date(now - 2 * DAY).toISOString(),
    },
    {
      id: 'SET-5002',
      auctionId: 'AUC-1011',
      winnerId: 'usr-maya',
      winningBid: 8900,
      declaredAt: new Date(now - 11 * DAY).toISOString(),
      paymentStatus: 'Payment Completed',
      deliveryStatus: 'Shipped',
      updatedAt: new Date(now - 1 * DAY).toISOString(),
    },
    {
      id: 'SET-5003',
      auctionId: 'AUC-1012',
      winnerId: 'usr-arjun',
      winningBid: 325000,
      declaredAt: new Date(now - 25 * DAY).toISOString(),
      paymentStatus: 'Awaiting Payment',
      deliveryStatus: 'Processing',
      updatedAt: new Date(now - 12 * DAY).toISOString(),
    },
  ];

  const notifications = [
    {
      id: 'NTF-1',
      title: 'Two closed auctions await winner declaration',
      message: 'Reference Direct-Drive Vinyl Turntable and Analog 8-Voice Polyphonic Synthesizer have ended with valid bids.',
      timestamp: new Date(now - 2 * HOUR).toISOString(),
      read: false,
      targetPage: 'settlement',
    },
    {
      id: 'NTF-2',
      title: 'New high bid on Rose-Gold Chronograph Watch',
      message: 'Arjun Menon placed a bid of $13,500 on AUC-1005.',
      timestamp: new Date(now - 3 * HOUR).toISOString(),
      read: false,
      targetPage: 'auction-detail',
      targetId: 'AUC-1005',
    },
    {
      id: 'NTF-3',
      title: 'Payment completed for Ceylon Sapphire Ring',
      message: 'Settlement SET-5002 has moved to Shipped delivery status.',
      timestamp: new Date(now - 1 * DAY).toISOString(),
      read: true,
      targetPage: 'settlement',
    },
  ];

  const activities = [
    { id: 'ACT-1', type: 'bid', text: 'Arjun Menon bid $13,500 on Rose-Gold Mechanical Chronograph Watch', timestamp: new Date(now - 2 * HOUR).toISOString() },
    { id: 'ACT-2', type: 'bid', text: 'David Okafor bid $2,650 on Classic Brass-Dial Rangefinder Camera', timestamp: new Date(now - 3 * HOUR).toISOString() },
    { id: 'ACT-3', type: 'bid', text: 'Maya Patel bid $6,450 on Obsidian & Gold Leaf Abstract Canvas', timestamp: new Date(now - 5 * HOUR).toISOString() },
    { id: 'ACT-4', type: 'auction', text: 'Cast Bronze Equilibrium Sculpture scheduled for upcoming release', timestamp: new Date(now - 1 * DAY).toISOString() },
    { id: 'ACT-5', type: 'settlement', text: 'Ceylon Sapphire & Platinum Solitaire Ring marked Shipped', timestamp: new Date(now - 1 * DAY).toISOString() },
    { id: 'ACT-6', type: 'settlement', text: '1892 Brass Meridian Celestial Globe delivered to Maya Patel', timestamp: new Date(now - 2 * DAY).toISOString() },
  ];

  return {
    categories,
    users,
    auctions,
    bids,
    watchlists,
    autoBids,
    settlements,
    notifications,
    activities,
  };
}
