import Foundation
import UIKit

/** Bundled flat-lay photo per product handle (Android Feed.FLAT_RES parity). */
enum FlatLays {
    static let files: [String: String] = [
        "the-hartwell-summer-shirt": "fl_the_hartwell_summer_shirt.webp",
        "the-davos": "fl_the_davos.webp",
        "the-burghley-saddle": "fl_the_burghley_saddle.webp",
        "the-vence": "fl_the_vence.webp",
        "the-zermatt-shirt": "fl_the_zermatt.webp",
        "the-menton-shirt": "fl_the_menton.webp",
        "the-st-raphael": "fl_the_st_raphael.webp",
        "the-morvayne-court": "fl_the_morvayne_court.webp",
        "the-lombard-crest": "fl_the_lombard_crest.webp",
        "the-valdorne-polo": "fl_the_valdorne_polo.webp",
        "the-havelock-polo": "fl_the_havelock_polo.webp",
        "the-vauxmont-shirt": "fl_the_vauxmont_shirt.webp",
        "rothwell-summer-chester-tm": "fl_rothwell_summer_chester_tm.webp",
        "the-brunello-chester-tm": "fl_the_brunello_chester_tm.webp",
        "the-montverde-waffle-shirt": "fl_the_montverde_waffle_shirt.webp",
        "the-hurlingham-chester-tm": "fl_the_hurlingham_chester_tm.webp",
        "the-belladonna-chester-tm": "fl_the_belladonna_chester_tm.webp",
        "the-thoroughbred-safari-shirt": "fl_the_thoroughbred_safari_shirt.webp",
        "the-grand-varenne-chester-tm": "fl_the_grand_varenne_chester_tm.webp",
        "the-marlowe-reserve": "fl_the_marlowe_reserve.webp",
        "the-silverstone-verona-shirt": "fl_the_silverstone_verona_shirt.webp",
        "the-avellon-court-shirt": "fl_the_avellon_court.webp",
        "the-vallerose-crest": "fl_the_vallerose_crest.webp",
        "the-valcourt-shirt": "fl_the_valcourt_shirt.webp",
        "the-bellavere-chester-tm": "fl_the_bellavere_chester_tm.webp",
        "the-montagne-shirt": "fl_the_montagne_shirt.webp",
        "the-cardinal-estate": "fl_the_cardinal_estate.webp",
        "the-positano-summer-shirt": "fl_the_positano_summer_shirt.webp",
        "the-belvoir-summer-chester-tm": "fl_the_belvoir_chester_tm.webp",
        "the-goodwood-estate": "fl_the_goodwood_estate.webp",
        "the-capri-coast": "fl_the_capri_coast.webp",
        "the-montara-polo": "fl_the_montara_polo.webp",
        "the-rothschild-summer-chester-tm": "fl_the_rothschild_summer_chester_tm.webp",
        "the-garrison-arm": "fl_the_garrison_arm.webp",
        "the-alderton-summer-chester-tm": "fl_the_alderton_summer_chester_tm.webp",
        "the-castello-summer-chester-tm": "fl_the_castello_summer_chester_tm.webp",
        "the-ravello-paddock-shirt": "fl_the_ravello_paddock_shirt.webp",
        "the-blackwood-summer-chester-tm": "fl_the_blackwood_summer_chester_tm.webp",
        "the-westbridge-pathfinder-shirt": "fl_the_westbridge_pathfinder_shirt.webp",
        "the-denham-shirt": "fl_the_denham_shirt.webp",
        "the-baronhill": "fl_the_baronhill.webp",
        "the-monterro": "fl_the_monterro.webp",
        "the-glenmont-loafers": "fl_the_glenmont_loafers.webp",
        "the-summer-toscana-chester-tm": "fl_the_summer_toscana_chester_tm.webp",
        "the-summer-saddlebrook-chester-tm": "fl_the_summer_saddlebrook_chester_tm.webp",
        "the-summer-grantham-chester-tm": "fl_the_summer_grantham_chester_tm.webp",
        "the-summer-kings-chariot-chester-tm": "fl_the_summer_kings_chariot_chester_tm.webp",
        "the-saddlefield-summer-shirt-chester-tm": "fl_the_saddlefield_summer_shirt_chester_tm.webp",
        "the-ashmere-graphite-denim": "fl_the_ashmere_graphite_denim.webp",
        "the-alderwick-moonlit-denim": "fl_the_alderwick_moonlit_denim.webp",
        "the-lorenzo-estate-shirt": "fl_the_lorenzo_chester_estate.webp",
        "the-dunsfold-chester-tm": "fl_the_summer_dunsfold_chester_tm.webp",
        "the-rothwell-waffle-shirt": "fl_the_rothwell_waffle_shirt.webp",
        "the-duke-s-trailblazer": "fl_the_duke_s_trailblazer.webp",
        "the-westburry-gallop": "fl_the_westburry_gallop.webp",
        "the-lockwood-estate": "fl_the_lockwood_estate.webp",
        "the-hawthorne-shirt": "fl_the_hawthorne_shirt.webp",
        "the-cotswold-shirt": "fl_the_cotswold_shirt.webp",
        "the-summer-sundowner-shirt": "fl_the_summer_sundowner_shirt.webp",
        "the-barrowfield": "fl_the_barrowfield.webp",
        "the-sicilian-sand-shirt": "fl_the_sicilian_sand_shirt.webp",
        "the-westcroft-shirt": "fl_the_westcroft_shirt.webp",
        "the-lavender-stallion-shirt": "fl_the_lavender_stallion_shirt.webp",
        "the-winchester-outrider": "fl_the_winchester_outrider.webp",
        "the-white-cavalier": "fl_the_white_cavalier.webp",
        "the-hampshire-horsemen": "fl_the_hampshire_horsemen.webp",
        "the-dunhill-rust": "fl_the_dunhill_rust.webp",
        "the-montford-midnight": "fl_the_montford_midnight.webp",
        "the-tuscan-olive": "fl_the_tuscan_olive.webp",
        "the-milan-admiral": "fl_the_milan_admiral.webp",
        "the-wexford-cavalier": "fl_the_wexford_cavalier.webp",
        "the-portofino-viscount": "fl_the_portofino_viscount.webp",
        "the-house-of-marlborough": "fl_the_house_of_marlborough.webp",
        "the-chestnut-manor": "fl_the_chestnut_manor.webp",
        "the-santorini-summer-sky": "fl_the_santorini_summer_sky.webp",
        "the-olive-regiment": "fl_the_olive_regiment.webp",
        "the-riviera-noir": "fl_the_riviera_noir.webp",
        "the-cannes-summer-double-breast-chester-tm": "fl_the_cannes_summer_double_breast_chester_tm.webp",
        "the-summer-stienfield-chester-tm": "fl_the_summer_stienfield_chester_tm.webp",
        "the-valcrest-shirt": "fl_the_valcrest_shirt.webp",
        "the-halston-blue-shirt": "fl_the_halston_blue_shirt.webp",
        "the-phantom-crest": "fl_the_phantom_crest.webp",
        "the-brigadier-arm": "fl_the_brigadier_arm.webp",
        "double-pocket-studded-bronze-shirt": "fl_double_pocket_studded_bronze_shirt.webp",
        "the-tartan-guard-shirt": "fl_the_tartan_guard_shirt.webp",
        "the-summer-double-breasted-safari-shirt": "fl_the_summer_double_breast_safari_shirt.webp",
        "the-imperial-ranger-shirt": "fl_the_imperial_ranger_shirt.webp",
        "the-garnet-estate-polo": "fl_the_garnet_estate_polo.webp",
        "the-sahara-sandstorm": "fl_the_sahara_sandstorm.webp",
        "the-oakshield-wayfarer": "fl_the_oakshield_wayfarer.webp",
        "the-bolted-frost": "fl_the_bolted_frost.webp",
        "the-voyager-saddle": "fl_the_voyager_saddle.webp",
        "the-whitemore-court": "fl_the_whitemore_court.webp",
        "rosecliff-monarch": "fl_the_rosecliff_monarch.webp",
        "the-emperors-emerald": "fl_the_emperor_s_emerald.webp",
        "the-obsidian-marshall": "fl_the_obsidian_marshall.webp",
        "the-clayford-lineage": "fl_the_clayford_lineage.webp",
        "driftwood-safari": "fl_driftwood_safari.webp",
        "the-sandridge-explorer": "fl_the_sandridge_explorer.webp",
        "montclair-authority": "fl_montclair_authority.webp",
        "the-oxford-ridges": "fl_the_oxford_ridges.webp",
        "the-ashford-lancaster": "fl_the_ashford_lancaster.webp",
        "the-rosewood-manor": "fl_the_rosewood_manor.webp",
        "darkmoor-command": "fl_darkmoor_command.webp",
        "the-signature-sandune": "fl_the_signature_sandune.webp",
        "the-crownfield-leather-jacket": "fl_the_crownfield_leather_jacket.webp",
        "the-kingsford-expedition": "fl_the_kingsford_expedition.webp",
        "the-verdant-command-crest": "fl_the_verdant_command_crest.webp",
        "the-cobalt-regent": "fl_the_cobalt_regent.webp",
        "the-kingsmen-cavalry-shirt": "fl_the_kingsmen_cavalry_shirt.webp",
        "the-ravenshire-regiment": "fl_the_ravenshire_regiment.webp",
        "workshire-emblem": "fl_workshire_emblem.webp",
        "the-glenroy-stealth": "fl_the_glenroy_stealth.webp",
        "the-buckingham-umber": "fl_the_buckingham_umber.webp",
        "the-richmond-stripes": "fl_the_richmond_stripes.webp",
        "the-cambridge-waffle": "fl_the_cambridge_waffle.webp",
        "the-white-knight-shirt": "fl_the_white_knight_shirt.webp",
        "the-harrington-hook": "fl_the_harrington_hook.webp",
        "the-brown-haverford-shirt": "fl_the_brown_haverford_shirt.webp",
        "the-barons-blue-shirt": "fl_the_baron_s_blue_shirt.webp",
        "the-monarch-ashford": "fl_the_monarch_ashford.webp",
        "the-kensignton-grid": "fl_the_kensignton_grid.webp",
        "the-belted-noir": "fl_the_belted_noir.webp",
        "the-spirit-of-riviera": "fl_the_spirit_of_riviera.webp",
        "the-windsor-crestridge": "fl_the_windsor_crestridge.webp",
        "the-studded-brigade": "fl_the_studded_brigade.webp",
        "the-stripes-of-versailles": "fl_the_stripes_of_versailles.webp",
        "the-duke-of-azure-shirt": "fl_the_duke_of_azure_shirt.webp",
        "the-elmridge-tweed-pocket-shirt": "fl_the_elmridge_tweed_pocket_shirt.webp",
        "the-aurum-lock-polo": "fl_the_aurum_lock_polo.webp",
        "the-steel-amethyst-shirt": "fl_the_steel_amethyst_shirt.webp",
        "the-mulberry-estate-utilitarian-shirt": "fl_the_mulberry_estate_utilitarian_shirt.webp",
        "the-brushed-sandford-polo": "fl_the_brushed_sandford_polo.webp",
        "the-viceroy-s-harness-limited-edition": "fl_the_viceroy_s_harness_limited_edition.webp",
        "the-french-riviera-safari-shirt": "fl_the_french_riviera_safari_shirt.webp",
        "the-navy-sovereign-safari-shirt": "fl_the_navy_sovereign_safari_shirt.webp",
        "the-duke-fire-brick-double-buckle-shirt": "fl_the_duke_fire_brick_double_buckle_shirt.webp",
        "heritage-cross-stitch-heirloom-shirt": "fl_heritage_cross_stitch_heirloom_shirt.webp",
        "savannah-safari-shirt": "fl_savannah_safari_shirt.webp",
        "aqua-marine-shirt": "fl_aqua_marine_shirt.webp",
        "ice-blue-waffle-shirt": "fl_ice_blue_waffle_shirt.webp",
        "brunswick-olive-shirt": "fl_brunswick_olive_shirt.webp",
        "alpine-cable-shirt": "fl_alpine_cable_shirt.webp",
        "the-savannah-trail-safari-shirt": "fl_the_savannah_trail_safari_shirt.webp",
        "the-skyline-anchor-button-safari-shirt": "fl_the_skyline_anchor_button_safari_shirt.webp",
        "the-white-monaco-summer-club-shirt-1-0": "fl_the_white_monaco_summer_club_shirt_1_0.webp",
        "the-bucklefield-utility-shirt": "fl_the_bucklefield_utility_shirt.webp",
        "the-brassline-sailors-groove-polo": "fl_the_brassline_sailors_groove_polo.webp",
        "the-brassline-olive-amazonico-polo": "fl_the_brassline_olive_tropical_polo.webp",
        "the-blue-tsunami-threads-polo": "fl_the_blue_tsunami_threads_polo.webp",
        "the-deep-sea-casablanca-style-5-buttoned-shirt": "fl_the_deep_sea_casablanca_style_5_buttonshirt.webp",
        "the-forest-casablanca-style-5-buttoned-shirt": "fl_the_forest_casablanca_style_5_button_shirt.webp",
        "the-baby-blue-casablanca-style-5-buttoned-shirt": "fl_the_baby_blue_casablanca_style_5_button_shirt.webp",
        "the-desert-casablanca-style-5-buttoned-shirt": "fl_the_desert_casablanca_style_5_button_shirt.webp",
        "the-lemon-casablanca-style-5-buttoned-shirt": "fl_the_lemon_casablanca_style_5_button_shirt.webp",
        "the-matcha-casablanca-style-5-button-linen-blend-shirt": "fl_the_matcha_casablanca_style_5_button_linen_blend_shirt.webp",
        "the-white-cuffless-santa-monica-safari-shirt": "fl_the_white_cuffless_santa_monica_safari_shirt.webp",
        "the-rustic-manor-polo": "fl_the_rustic_manor_polo.webp",
        "the-navy-blue-dive-master-shirt": "fl_the_navy_blue_dive_master_shirt.webp",
        "the-bronzeleaf-maroon-shirt": "fl_the_bronzeleaf_plum_shirt.webp",
        "the-greywood-classic-shirt": "fl_the_greywood_classic_shirt.webp",
        "the-pink-mayfair-shirt": "fl_the_pink_mayfair_shirt.webp",
        "the-green-huntsman-shirt": "fl_the_green_huntsman_shirt.webp",
        "amalfi-lemon-shirt": "fl_amalfi_lemon_shirt.webp",
        "the-blue-renaissance-shirt": "fl_the_blue_renaissance_shirt.webp",
        "the-olive-amazonico-shirt": "fl_the_olive_amazonico_shirt.webp",
        "classic-mafia-polo": "fl_classic_black_mafia_polo.webp",
        "midnight-blue-anchor-shirt": "fl_midnight_blue_anchor_shirt.webp",
        "the-ascot-henley": "flat_ascot_henley.jpg",
        "the-summer-highrove-chester-tm": "flat_highrove.jpg",
        "the-richberg-vintage-blue-denim": "flat_richberg.jpg",
        "the-summer-northwick-chester-tm": "flat_northwick.jpg",
        "the-summer-eddington-chester-tm": "flat_eddington.jpg",
        "the-st-tropez-shirt": "flat_st_tropez.jpg",
        "the-darkridge-sherling": "flat_darkridge_sherling.jpg",
        "the-whitemore-crestfield": "flat_whitemore.jpg",
        "the-kingswood-emerald": "flat_kingswood.jpg",
    ]
    static func path(_ handle: String) -> String? {
        if let f = files[handle] {
            let ns = f as NSString
            if let b = Bundle.main.path(forResource: ns.deletingPathExtension, ofType: ns.pathExtension) { return b }
        }
        return Remote.path(handle)
    }

    /** 324: flat lays for products launched after this build. A small manifest on the free
     *  dj-shop-order Pages site lists handle -> file; files are cached on the device and used
     *  only when no bundled flat lay exists. No manifest or a bad file = nothing changes. */
    enum Remote {
        static let base = URL(string: "https://khandpurarsh-sys.github.io/dj-shop-order/flatlays/")!
        static let maxBytes = 4 * 1024 * 1024
        private static var dir: URL {
            let d = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0].appendingPathComponent("flatlays", isDirectory: true)
            try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
            return d
        }
        static func valid(_ handle: String) -> Bool {
            !handle.isEmpty && handle.count <= 120 && handle.range(of: "^[a-z0-9][a-z0-9-]*$", options: .regularExpression) != nil
        }
        static func validName(_ name: String) -> Bool {
            !name.isEmpty && name.count <= 160 && !name.contains("/") && !name.contains("..") && !name.contains(":") && !name.contains("?")
        }
        static func path(_ handle: String) -> String? {
            guard valid(handle) else { return nil }
            let u = dir.appendingPathComponent(handle + ".img")
            return FileManager.default.fileExists(atPath: u.path) ? u.path : nil
        }
        /** Returns true when at least one file changed. */
        @discardableResult static func sync(defaults: UserDefaults = .standard) async -> Bool {
            var req = URLRequest(url: base.appendingPathComponent("index.json"))
            req.cachePolicy = .reloadIgnoringLocalAndRemoteCacheData
            req.timeoutInterval = 8
            guard let (data, resp) = try? await URLSession.shared.data(for: req),
                  (resp as? HTTPURLResponse)?.statusCode == 200,
                  let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
                  let files = obj["files"] as? [String: String] else { return false }
            var seen = defaults.dictionary(forKey: "djshop.flatRemote") as? [String: String] ?? [:]
            var changed = false
            for (handle, name) in files where valid(handle) && validName(name) && seen[handle] != name {
                guard let url = URL(string: name, relativeTo: base), url.host == base.host else { continue }
                var r = URLRequest(url: url)
                r.cachePolicy = .reloadIgnoringLocalAndRemoteCacheData
                r.timeoutInterval = 20
                guard let (bytes, rr) = try? await URLSession.shared.data(for: r),
                      (rr as? HTTPURLResponse)?.statusCode == 200,
                      bytes.count > 1000, bytes.count <= maxBytes,
                      UIImage(data: bytes) != nil else { continue }
                let dest = dir.appendingPathComponent(handle + ".img")
                if (try? bytes.write(to: dest, options: .atomic)) != nil {
                    seen[handle] = name
                    changed = true
                }
            }
            if changed { defaults.set(seen, forKey: "djshop.flatRemote") }
            return changed
        }
    }
}
