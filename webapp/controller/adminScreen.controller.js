sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/m/Dialog",
	"sap/m/Button",
	"sap/m/MessageItem",  
	'sap/m/MessageView',  
	'sap/m/Bar',
	'sap/m/Title'
],
function (Controller,JSONModel,Dialog,Button,MessageItem,MessageView,Bar,Title) {
    "use strict";

    return Controller.extend("com.tco.medassist.controller.adminScreen", {
        onInit: function () {
			debugger;
            this._oBundle = this.getOwnerComponent().getModel("i18n").getResourceBundle();
            this._isErr = [];
			
			this.errorMsg = [];
            this.oBusy = new sap.m.BusyDialog();
			this.oBusy.setBusyIndicatorDelay(0);
			var oView = this.getView();
            
			var oModelInp = new JSONModel({
            });
			oView.setModel(oModelInp, "formMdl"); 
            

            var oModel = new JSONModel();
			this.getView().setModel(oModel, "employeeMdl");

            var that = this;
			this.oBusy.open();
			this.getOwnerComponent().getModel().read("/EmployeeEntitySet", {
				success: function(oData) {
					that.oBusy.close();
					that.getView().getModel("employeeMdl").setData(oData);
					var oObject = oData.results[1];
					var formMdl = that.getView().getModel("formMdl");
					formMdl.setProperty("/EmployeeName",oObject.Ename);
					formMdl.setProperty("/Pernr",oObject.Pernr);
					formMdl.setProperty("/Kostl",oObject.Kostl);            
				},
				error: function(oErr) {
					that.oBusy.close();
                    that.makeErrMsg(oErr);
				}
			});
            
        }, 
		onEmpChanged:function(oEvt){
            if (oEvt.getSource().getSelectedKey() == "") {
				
				var formMdl = this.getView().getModel("formMdl");
				formMdl.setProperty("/Pernr","");
				formMdl.setProperty("/Kostl","");
				formMdl.setProperty("/EmployeeName","");
				oEvt.getSource().setValueState("Error");
				this.getView().byId("subBtn").setEnabled(false);
			}
		},
        onChangeEmp:function(oEvt){
            debugger;			
			var formMdl = this.getView().getModel("formMdl");
			try {						
				oEvt.getSource().setValueState("None");		
				var oObject = oEvt.getParameter("selectedItem").getBindingContext("employeeMdl").getObject();
				formMdl.setProperty("/Pernr",oObject.Pernr);
				formMdl.setProperty("/Kostl",oObject.Kostl);
				formMdl.setProperty("/EmployeeName",oObject.Ename);
				this.getView().byId("subBtn").setEnabled(true);
			} catch (error) {
				
				formMdl.setProperty("/Pernr","");
				formMdl.setProperty("/Kostl","");
				formMdl.setProperty("/EmployeeName","");
				oEvt.getSource().setValueState("Error");
				this.getView().byId("subBtn").setEnabled(false);
			}
        },
        onChangeReqType:function(oEvt){
            var applKey = oEvt.getSource().getSelectedKey();
            var applText = oEvt.getSource().getSelectedItem().getText();
            this.getView().getModel("formMdl").setProperty("/Type",applKey);
        },         
        onSubmitPress: function(){
            var formMdl = this.getView().getModel("formMdl");
            var formData = formMdl.getData();
            formData.UserAction = "S";
			var that = this;
			that.oBusy.open();

			// Dummy call to FormDocsSet to call deep entity
			formData.FormDocsSet = [{}];
            
			this.getView().getModel().create("/FormSet", formData, {
				success: function(oData) {
                    debugger;
                    that.oBusy.close();
                    sap.m.MessageBox.show(that._oBundle.getText("submitSuccess", oData.Id), {
                        icon: sap.m.MessageBox.Icon.SUCCESS,
                        title: "Success",
                        actions: [sap.m.MessageBox.Action.OK],
                        onClose: function(oAction) {
                            if (sap.m.MessageBox.Action.OK === oAction) {
                                that.oBusy.close();
                                var oCrossAppNavigator = sap.ushell.Container.getService("CrossApplicationNavigation");
                                oCrossAppNavigator.toExternal({
                                    target: {
                                        shellHash: "#Shell-home"
                                    }
                                });
                            }
                        }
                    });
					// everything is OK 
				},
				error: function(oErr) {
					that.oBusy.close();
                    that.makeErrMsg(oErr);
				},
				async: true, // execute async request to not stuck the main thread
				urlParameters: {} // send URL parameters if required 
			});
        },
        makeErrMsg:function(oErr){

            var errText = JSON.parse(oErr.responseText).error.message.value;            
            this.errorMsg.push({"type":"Error","title":errText});
            this.oBusy.close();
            this.displayErrMsg();
        },
		displayErrMsg: function(oEvt){
			var that = this;
				var oMessageTemplate = new MessageItem({
				type: '{type}',
				title: '{title}',
				description: '{description}',
				subtitle: '{subtitle}'
			});
			

			var oModel = new JSONModel();

			oModel.setData(this.errorMsg);

			this.oMessageView = new MessageView({
				showDetailsPageHeader: false,
				
				items: {
					path: "/",
					template: oMessageTemplate
				}
			});

			this.oMessageView.setModel(oModel);
			this.oDialog = new Dialog({
				resizable: true,
				content: this.oMessageView,
				state: 'Error',
				beginButton: new Button({
					press: function () {
						this.getParent().close();
						that.errorMsg = [];
					},
					text: this._oBundle.getText("Close")
				}),
				customHeader: new Bar({
					contentMiddle: [
						new Title({
							text: this._oBundle.getText("Error")
						})
					]
				}),
				contentHeight: "30%",
				contentWidth: "30%",
				verticalScrolling: false
			});
			
			this.oDialog.open();
		}
    });
});
