# Play21 corresponding-source candidate

This is the isolated, exact source snapshot for Production Calendar 1.3.3 (versionCode 21, applicationId com.timontools.productioncalendar.kz, Android 26–36) under GPL-3.0-only.

The top-level files are the unchanged historical main branch (including its README, TESTING and closed-test signup). **Use `cd play21`** for the Play candidate; top-level build and root SHA256SUMS belong to the existing main version, not Play21. The historical Play17 branch is separate and remains unchanged. No app is signed, published, available for download, or enrolled in testing by this source branch.

All 88 files from the reviewed version-21 source archive are retained byte-for-byte, including complete corresponding source, build/test scripts, lockfile, test fixtures, README, LICENSE and NOTICE. These are independently checked by `python3 verify-source.py`, which checks the exact path set and SHA256 of all 88 files; it rejects an altered or extra source/test/manifest file and all symlinks. The three new branch documentation/verification files and generated top-level directories `out/` and `node_modules/` are outside that manifest because they are not archived source inputs. The Git commit independently pins the new manifest and verification files. There is no change to the historical root verification scope.

From the branch root:

~~~sh
cd play21
python3 verify-source.py
# See README.md for exact SDK/dependency requirements.
# For tests, resolve the reviewed lockfile with scripts disabled:
npm ci --ignore-scripts --no-audit --no-fund
python3 verify-source.py
bash play/test.sh
# For unsigned build with locally installed Android Platform 36,
# Build Tools 36.0.0, JDK, and bundletool 1.18.2:
export ANDROID_HOME=/path/to/android-sdk
export BUNDLETOOL=/path/to/bundletool-all-1.18.2.jar
python3 verify-source.py
bash play/build.sh
~~~

The source archive SHA256 is f44e19cecfddad229b0ce1ea9359a4824469d962389c3e261966ecd3caf0174b. The independently validated unsigned AAB SHA256 is 22ae0da8eb6f39daf8def9561dddf210b8e6f896b33112d5e3a23a5e25f2ac98 (111235 bytes). Ten packaged assets match this exact archived source. These hashes document separate artifacts; no AAB or private signing information is present in this branch. Rebuilding may differ in ZIP metadata or compiler outputs; a release artifact must be separately verified.

The 2028+ calendar is a forecast with explicitly incomplete holiday/transfer coverage, not an official balance. Summed-time calculations apply to explicitly selected periods, with no full-month cash result if scope or statutory compensation is unresolved; actual pay depends on the employment contract and confirmed records. The independent review passed code21 for the defined previous defects (114 Node tests, 11 negative source checks, independent 16 synthetic route/domain cases). Android WebView/physical device, accessibility, actual upgrade, release signer/Play Console, privacy disclosures and individual payroll validation remain separate owner-controlled gates.
