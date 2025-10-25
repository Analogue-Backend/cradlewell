const deleteAccountModel = require("../../Models/deleteAccountModel")

exports.getAllDeleteAccount = async (req,res) =>{
try{
    const deleteAccountRequests = await deleteAccountModel.find().sort({ createdAt: -1 });
    console.log(deleteAccountRequests);
    res.render('deleteAccounts',{
        deleteAccountRequests:deleteAccountRequests,
        success:req.flash('success'),
        error:req.flash('error')
    });
}catch(err){
    console.log(err);
    res.redirect('/admin/deleteAccounts')
}
};

exports.deleteAccountModelDelete= async(req,res)=>{
    try{
    const { deleteAccountId } = req.params;
    const deleteAccountRequests = await deleteAccountModel.findByIdAndDelete(deleteAccountId);
     if(!deleteAccountRequests){
            req.flash('error','Banner not found');
            return res.redirect('/admin/deleteAccounts');
        }
        req.flash("success","Delete account requests deleted successfully")
        res.redirect('/admin/deleteAccounts')
          } catch(err){
        console.log(err);
        req.flash("error","Error deleting category");
        res.redirect('/admin/deleteAccounts');
    }
};