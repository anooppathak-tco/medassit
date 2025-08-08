sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/m/Dialog"
	
], function(Controller,JSONModel,Dialog) {
    "use strict";

    return Controller.extend("com.tco.medassist.controller.Approver", {
        onInit: function () {
            
			this.oRouter = this.getOwnerComponent().getRouter();
			this.oRouter.getRoute("hrSpecialist").attachMatched(this._onRouteMatched, this);

			this._oBundle = this.getOwnerComponent().getModel("i18n").getResourceBundle();
			this._decisions = [];
            this.errorMsg = [];
			this.oBusy = new sap.m.BusyDialog();
			this.oBusy.setBusyIndicatorDelay(0);
			var oView = this.getView();

			var oModelDocs = new JSONModel({"htmlTxt":""});
			oView.setModel(oModelDocs, "textMdl"); 
            
			var oModelInp = new JSONModel({
            });
			oView.setModel(oModelInp, "formMdl");  

			
        },
		_onRouteMatched: function(oEvt) {
			var that = this;
			var sRequestId = oEvt.getParameter("arguments").Id;
            sRequestId = Number(sRequestId);
            var that = this;
			this.oBusy.open();
			this.getOwnerComponent().getModel().read("/FormSet('" + sRequestId + "')", {
				success: function(oData) {
					that.oBusy.close();
                    debugger;
                    var textFirst = that._oBundle.getText("textFirst");
                    var textLast = that._oBundle.getText("textLast");
                    var htmlText = "<p>"+textFirst+"<span style=\"color:blue;\">"+oData.OhName+"</span>"+textLast+"</p>";
                    var oMdl = that.getView().getModel("textMdl");
					oMdl.setProperty("/htmlTxt",htmlText);      
				},
				error: function(oErr) {
					that.oBusy.close();
				}
			});
        },
		onSubmitDialogPress: function () {
			if (!this.oSubmitDialog) {
				this.oSubmitDialog = new Dialog({
					type: sap.m.DialogType.Message,
					title: this._oBundle.getText("Confirm"),
					content: [
						new sap.m.Label({
							text: this._oBundle.getText(sNote),
							labelFor: "submissionNote"
						}),
						new sap.m.TextArea("submissionNote", {
							width: "100%",
							placeholder: "Add note (optional)",
							liveChange: function (oEvent) {
								var sText = oEvent.getParameter("value");
								this.oSubmitDialog.getBeginButton().setEnabled(sText.length > 0);
							}.bind(this)
						})
					],
					beginButton: new Button({
						type: sap.m.ButtonType.Emphasized,
						text: "Confirm",
						enabled: true,
						press: function () {
							var sText = sap.ui.getCore().byId("submissionNote").getValue();
							this.getView().getModel("formMdl").setProperty("/UserAction",action);
							this.oSubmitDialog.close();
						}.bind(this)
					}),
					endButton: new Button({
						text: "Cancel",
						press: function () {
							this.oBusy.close();
							this.oSubmitDialog.close();
						}.bind(this)
					})
				});
			}

			this.oSubmitDialog.open();
		},        
		onSubmit:function(sText){
			var formData = this.getView().getModel("formMdl").getData();
			var that = this;
			var isErr = false;
			var isUploadEnabled = formData.UploadFiles;
			if (isUploadEnabled) {				
				//When OH will upload files for employee
				isErr = this.validateDocs();
				if(isErr){
					sap.m.MessageToast.show(this._oBundle.getText("correctErrors"));
					return;
				}
			}
			that.oBusy.open();
			this.getView().getModel().create("/FormSet", formData, {
				success: function(oData) {
                    debugger;
                    that.oBusy.close();
					if (isUploadEnabled) {						
						that.onUploadAllFile(oData.Id);
					}
                    sMessage = that._oBundle.getText(sText);
                    sap.m.MessageBox.show(sMessage, {
                        icon: sap.m.MessageBox.Icon.SUCCESS,
                        title: "Success",
                        actions: [sap.m.MessageBox.Action.OK],
                        onClose: function(oAction) {
                            if (sap.m.MessageBox.Action.OK === oAction) {
                                that.oBusy.close();
                                var oCrossAppNavigator = sap.ushell.Container.getService("CrossApplicationNavigation");
                                oCrossAppNavigator.toExternal({
                                    target: {
                                        shellHash: "#WorkflowTask-displayInbox"
                                    }
                                });
                            }
                        }
                    });
					// everything is OK 
				},
				error: function(err) {
                    debugger;
					// some error occuerd 
					var errText = JSON.parse(err.responseText).error.message.value;
					
					that.errorMsg.push({"type":"Error","title":errText});
					that.oBusy.close();
					that.displayErrMsg();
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
