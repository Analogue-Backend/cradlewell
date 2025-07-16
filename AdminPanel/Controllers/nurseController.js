const NurseModel = require("../../Models/NurseModel");

exports.getNurse = async (req,res) =>{
    try{
        const nurse = await NurseModel.find();
        return res.render("allNurse",{
            nurse,
            sucess: req.flash("success"),
            error: req.flash("error")
        });
    }catch(error){
        req.flash("error","Internal server error");
        return res.redirect("admin/dashboard")
    }
}