const { default: mongoose } = require("mongoose");
const adminNotificationModel = require("../../Models/adminNotificationModel");



module.exports = {
    renderAllNotifications:async(req,res) =>{
        try {
            const allNotifications = await adminNotificationModel.find({}).sort({createdAt:-1});
            console.log(req.session);
            return res.render('allAdminNotifications',{
                allNotifications,
                success:req.flash("success"),
                error:req.flash("error")
            }
            )
        } catch (error) {
            console.error(error);
            return res.redirect("/admin/dashboard")
        }
    },
    markNotificationAsRead:async(req,res) =>{
        try {
            const id = req.params.id;
            if(!mongoose.isValidObjectId(id) && id !== "all"){
                req.flash("error", "invalid notification id");
                return res.redirect('/admin/dashboard');
            }

            if(id == "all"){
                await adminNotificationModel.updateMany({}, {$set:{read:true}})
                req.flash("success", "Marked all notifications as read");
                return res.redirect("/admin/allnotifications")
            }

            const notificationExists = await adminNotificationModel.findOne({_id:id});

            notificationExists.read = true;
            await notificationExists.save();

            req.flash("success", "Notification Updated successfully");
            return res.redirect('/admin/allnotifications')
        } catch (error) {
            console.error(error);
            return res.redirect("/admin/dashboard")
        }
    },
    deleteNotification:async(req,res) =>{
        try {
            const id = req.params.id;
            if(!mongoose.isValidObjectId(id)){
                req.flash("error", "invalid notification id");
                return res.redirect('/admin/dashboard');
            }
            await adminNotificationModel.findByIdAndDelete(id);
            req.flash("success", "Notification deleted successfully");
            return res.redirect('/admin/allnotifications')
        } catch (error) {
            console.error(error);
            return res.redirect("/admin/dashboard")
        }
    }
}