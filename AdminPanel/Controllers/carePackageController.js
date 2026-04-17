const CarePackage = require('../../Models/CarePackageModel');
const SpecilizationModel = require('../../Models/SpecilizationModel');
const { updateFileUpload } = require('../../middlewares/auth')

exports.getAllCarePackages = async (req, res) => {
    try {
        const specilizations = await SpecilizationModel.find();
          const packages = await CarePackage.find().populate("specializations", "specializationName");
        console.log(specilizations)
        res.render('carePackages/list', {
             packages, 
            specilizations,
            success: req.flash('success'),
            error: req.flash('error')
            });
    } catch (err) {
        console.error(err);
        res.redirect('/admin/dashboard');
    }
};
exports.getAddCarePackage = async (req, res) => {
    try {
        const specializations = await SpecilizationModel.find(); // fetch all
        res.render('carePackages/form', {
            pkg: null,
            specializations, // pass to template
            success: req.flash('success'),
            error: req.flash('error')
        });
    } catch (err) {
        console.error(err);
        res.redirect('/admin/care-packages');
    }
};

const calcTimeSlots = (startTimes, durationHrs) => {
    const durationMins = parseInt(durationHrs) * 60;
    const list = Array.isArray(startTimes) ? startTimes : startTimes ? [startTimes] : [];
    const format = (hh, mm) => {
        const ampm = hh >= 12 ? 'PM' : 'AM';
        const hour = hh % 12 || 12;
        return `${hour}:${mm.toString().padStart(2, '0')}${ampm}`;
    };
    return list.filter(t => t).map(time => {
        const [h, m] = time.split(':').map(Number);
        const endMins = h * 60 + m + durationMins;
        const endH = Math.floor(endMins / 60) % 24;
        const endM = endMins % 60;
        return `${format(h, m)} - ${format(endH, endM)}`;
    });
};

exports.saveCarePackage = async (req, res) => {
    const { id, name, shift, days, description, videoConsultationCount, specializations, pauseCount, minDays } = req.body;

    const features = Array.isArray(req.body.features)
        ? req.body.features
        : req.body.features
        ? [req.body.features]
        : [];

    // Parse multi-duration blocks from form: durations[0][duration], durations[0][perDayPrice], durations[0][startTimes][]
    const rawDurations = req.body.durations || [];
    const durationsArr = Array.isArray(rawDurations) ? rawDurations : [rawDurations];
    const durations = durationsArr.map(d => ({
        duration: d.duration,
        perDayPrice: d.perDayPrice,
        timeSlots: calcTimeSlots(d.startTimes, d.duration),
    }));

    try {
        let picPath = null;
        if (req.files && req.files.pic) {
            if (id) {
                const existing = await CarePackage.findById(id);
                picPath = await updateFileUpload(req.files.pic, "carePackages", existing?.pic);
            } else {
                picPath = await updateFileUpload(req.files.pic, "carePackages");
            }
        }

        let parsedSpecializations = [];
        if (specializations) {
            try {
                parsedSpecializations = JSON.parse(specializations);
            } catch (err) {
                console.error('Invalid specializations data', err);
            }
        }

        const carePackageData = {
            name,
            shift: (name === 'Japa/Moba' || name === 'Nurse') ? (shift || '') : '',
            description,
            durations,
            days,
            features,
            videoConsultationCount,
            pauseCount,
            minDays,
            specializations: parsedSpecializations,
        };

        if (picPath) carePackageData.pic = picPath;

        if (id) {
            await CarePackage.findByIdAndUpdate(id, carePackageData);
            req.flash('success', 'CarePackage updated successfully');
        } else {
            await CarePackage.create(carePackageData);
            req.flash('success', 'CarePackage added successfully');
        }

        res.redirect('/admin/care-packages');
    } catch (err) {
        console.error('Error saving care package:', err);
        res.redirect('/admin/care-packages');
    }
};


// GET: Edit form
exports.getEditCarePackage = async (req, res) => {
    try {
        const pkg = await CarePackage.findById(req.params.id);
        if (!pkg) return res.redirect('/admin/care-packages');

        // Convert stored timeSlots back to 24hr startTimes per duration block
        const parseTo24HrTime = (str) => {
            const match = str.match(/(\d{1,2}:\d{2})(AM|PM)/i);
            if (!match) return "00:00";
            const [_, time, period] = match;
            let [hh, mm] = time.split(':').map(Number);
            if (period.toUpperCase() === 'PM' && hh !== 12) hh += 12;
            if (period.toUpperCase() === 'AM' && hh === 12) hh = 0;
            return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
        };

        if (pkg.durations && pkg.durations.length) {
            pkg.durations = pkg.durations.map((d, i) => ({
                blockIndex: i,
                duration: d.duration,
                perDayPrice: d.perDayPrice,
                startTimes: (d.timeSlots || []).map(slot => parseTo24HrTime(slot.split(' - ')[0])),
                timeSlots: d.timeSlots,
            }));
        } else {
            pkg.durations = [];
        }

        // <-- Critical: Convert ObjectIds to strings
        pkg.specializations = Array.isArray(pkg.specializations)
            ? pkg.specializations.map(String)
            : pkg.specializations
            ? [pkg.specializations.toString()]
            : [];

        const specializations = await SpecilizationModel.find(); // all specs

        res.render('carePackages/form', {
            pkg,
            specializations,
            success: req.flash('success'),
            error: req.flash('error')
        });

    } catch (err) {
        console.error(err);
        res.redirect('/admin/care-packages');
    }
};


// GET: Delete package
exports.deleteCarePackage = async (req, res) => {
    try {
        await CarePackage.findByIdAndDelete(req.params.id);
        req.flash('success','CarePackage Deleted Successfully')
        res.redirect('/admin/care-packages');
    } catch (err) {
        console.error(err);
        res.redirect('/admin/care-packages');
    }
};

exports.toggleCarePackage = async (req, res) => {
  try {
    const packageId = req.params.packageId;

    const pkg = await CarePackage.findById(packageId);
    if (!pkg) {
      return res.status(404).json({ success: false, message: "Care Package not found" });
    }
    pkg.isEnabled = !pkg.isEnabled;
    await pkg.save();
    return res.status(200).json({
      success: true,
      message: `Care Package ${pkg.isEnabled ? "enabled" : "disabled"} successfully`,
    });
  } catch (err) {
    console.error("Toggle Care Package Error:", err);
    return res.status(500).json({
      success: false,
      message: "An error occurred while toggling the care package",
    });
  }
};
