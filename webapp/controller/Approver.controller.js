sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/m/Dialog",
	"sap/m/Button",
	"sap/m/MessageItem",  
	'sap/m/MessageView',  
	'sap/m/Bar',
	'sap/m/Title',
	'sap/ui/core/Item',
    'sap/ui/layout/GridData'
], function(Controller,JSONModel,Dialog,Button,
            MessageItem,MessageView,
            Bar,Title,Item,GridData) {
    "use strict";

    return Controller.extend("com.tco.medassist.controller.Approver", {
        onInit: function () {
            
			this.oRouter = this.getOwnerComponent().getRouter();
			this.oRouter.getRoute("approve").attachMatched(this._onRouteMatched, this);

			this._oBundle = this.getOwnerComponent().getModel("i18n").getResourceBundle();
			this._decisions = [];
            this.errorMsg = [];
			this.oBusy = new sap.m.BusyDialog();
			this.oBusy.setBusyIndicatorDelay(0);
			var oView = this.getView();

			var oModelDocs = new JSONModel();
			oView.setModel(oModelDocs, "docMdl"); 

			var oModelDocs = new JSONModel({
				sNote:"",
				action:""
			});
			oView.setModel(oModelDocs, "submitDialogMdl"); 
            
			var oModelInp = new JSONModel({
            });
			oView.setModel(oModelInp, "formMdl"); 

			var oModelHTML = new JSONModel({"htmlTxt":""});
			oView.setModel(oModelHTML, "textMdl"); 

			
        },
		_onRouteMatched: function(oEvt) {
			var that = this;
			var sRequestId = oEvt.getParameter("arguments").Id;
            sRequestId = Number(sRequestId);
            var that = this;
			this.oBusy.open();
			const oModel = this.getOwnerComponent().getModel();
			const p1 = new Promise((resolve,reject) => {
					oModel.read("/FormSet('" + sRequestId + "')", {
						urlParameters: {
							"$expand": "FormDocsSet"
						},
						success: function(oData) {
							that.oBusy.close();
							debugger;
		
							var textFirstOh = that._oBundle.getText("textFirstOh");
							var textLastOh = that._oBundle.getText("textLastOh");
							var htmlText = "<p>"+textFirstOh+"<span style=\"color:red;\"> "+oData.OhName+" </span>"+textLastOh+"</p>";
							var oMdl = that.getView().getModel("textMdl");
							oMdl.setProperty("/htmlTxt",htmlText);   
		
							var oMdl = that.getView().getModel("formMdl");
							if(oData.Pernr !== oData.CreatorPernr){
								oData.ReturnEmpl = false;
							}
							oMdl.setData(oData);  
							oMdl.setProperty("/FormDocsSet",oMdl.getProperty("/FormDocsSet/results"));							
							resolve(oData);
								
						},
						error: function(oErr) {
							that.oBusy.close();
							reject(oErr);
						}
					});
				}
			)
			const p2 = new Promise((resolve,reject) => {
					oModel.read("/AttachTypesSet", {
						success: function(oData) {
							that.oBusy.close();
							that.getView().getModel("docMdl").setData(oData.results);
							resolve(oData);
						},
						error: function() {
							that.oBusy.close();
							that.makeErrMsg(oErr);
							reject(oErr);
						}
					});
				}
			)
			Promise.all([p1,p2]).then((results) => {
				this.generateDocForm();
			}
			)
			.catch((error) => {
				debugger;
			})
			
        },
        
        onChangeFile: function(oEvt){
            oEvt.getSource().setValueState("None");
        },
        handleFilePress: function(oEvt){
            var sMdl = oEvt.getSource().getModel("formMdl");  
            const parts =  oEvt.getSource().getId().split("_");
            const pathInp = "/FormDocsSet/" + parts[1];
            var oObj = sMdl.getObject(pathInp);
            var sEntityKey = "Id='" + encodeURIComponent(oObj.Id) + 
                                "',AttType='" + encodeURIComponent(oObj.AttType) + "'";
            var sPath = this.getView().getModel().sServiceUrl + "/FormDocsSet(" + sEntityKey + ")/$value";
            sap.m.URLHelper.redirect(sPath,true);
        },
		
        onUploadAllFile: function(docId){
            var id = docId;       
            var oView = this.getView();
            this.fileUploadArray.forEach(oFileUploaderObj => {
                
               // oFileUploaderObj.removeAllHeaderParameters();
                // Header Token
				oFileUploaderObj.setUseMultipart(false);
                var oCustomerHeaderToken = new sap.ui.unified.FileUploaderParameter({
                    name: "x-csrf-token",
                    value: this.getView().getModel().getSecurityToken()
                });

                oFileUploaderObj.addHeaderParameter(oCustomerHeaderToken);
                oFileUploaderObj.setSendXHR(true);

                var slugValue = id+ "|" + oFileUploaderObj.getValue() + "|" + oFileUploaderObj.getName(); 
                slugValue = encodeURIComponent(slugValue);
                var oCustomerHeaderSlug = new sap.ui.unified.FileUploaderParameter({
                    name: "slug",
                    value: slugValue
                });                        
                oFileUploaderObj.addHeaderParameter(oCustomerHeaderSlug);
                oFileUploaderObj.upload();
            });

        },
        
        generateDocForm: function(selKeyNum){
            var that = this;
            var oView = this.getView(); 
            var docUplodList = oView.byId("documentForm");
            docUplodList.destroyContent();      
			
			this.fileUploadArray = [];      
			this.fileToCheck = [];
            this._isErr = [];
            var itemArray = [];
            var formMdl = oView.getModel("formMdl");
			var isUploadEnabled = formMdl.getProperty("/UploadFiles");

			if (isUploadEnabled) {
				var itemArray = formMdl.getProperty("/FormDocsSet");
				var docData = oView.getModel("docMdl").getData();	 
				formMdl.setProperty("/FormDocsSet",itemArray);
				if(itemArray.length > 0){
					itemArray.forEach((element,index) => {               
						var oLabel = new sap.m.Label({text:element.Name,required:element.Required});
						var oLink = new sap.m.Link(
							{
								id:"fLink_" + index,
								text:element.FileName,
								press: this.handleFilePress.bind(this)
							}
						);                                         
						// itemArray.push({"CreaDate":"2024-01-01T00:01:01"});
						// formMdl.setProperty("/FormDocsSet/"+ index +"/AttType",element.Id);
						var oFileUploader = new sap.ui.unified.FileUploader(
							{
								id:"fUploader_" + index,
								name:element.AttType,
								uploadUrl: "/sap/opu/odata/sap/ZESS040_MED_SRV/FormDocsSet",                            
								change:that.onChangeFile.bind(that)
							}   
						);
						
						if (element.Required) {
							this.fileToCheck.push(oFileUploader); 						
						}
						this.fileUploadArray.push(oFileUploader);                     
						docUplodList.addContent(oLabel);                    
						docUplodList.addContent(oFileUploader);                   
						docUplodList.addContent(oLink);  
						
					});
				}
				else{
				// Display elements dynamically for upload documents
					docData.forEach((element,index) => {                    
						itemArray.push({"CreaDate":"2024-01-01T00:01:01"});
						formMdl.setProperty("/FormDocsSet/"+ index +"/AttType",element.Id);
						var oLabel = new sap.m.Label({text:element.Name,required:element.Required});
						var oFileUploader = new sap.ui.unified.FileUploader(
							{
								id:"fUploader_" + index,
								name:element.Id,
								uploadUrl: "/sap/opu/odata/sap/ZESS040_MED_SRV/FormDocsSet",                            
								change:that.onChangeFile.bind(that)
							}
						);
						if (element.Required) {
							this.fileToCheck.push(oFileUploader); 						
						}					
						this.fileUploadArray.push(oFileUploader);                    
						docUplodList.addContent(oLabel);                    
						docUplodList.addContent(oFileUploader); 
					
					});
				}
				
			} else {
				itemArray = formMdl.getProperty("/FormDocsSet");
				// Display elements dynamically for upload documents
				itemArray.forEach((element,index) => {
                    var oLabel = new sap.m.Label({text:element.Name});
                    var oLink = new sap.m.Link(
                        {
                            id:"fLink_" + index,
                            text:element.FileName,
                            press: this.handleFilePress.bind(this)
                        }
                    );                  
                    docUplodList.addContent(oLabel);                    
                    docUplodList.addContent(oLink);                              
            	});				
			}            
            
        },
        validateDocs: function(){
            var isErr = false;
            var oView = this.getView();
            var index = 0;
            var sId = 0;
            var oFileArray = this.fileToCheck;
            oFileArray.forEach((element) => {       
                if(!element.getValue()){
                        element.setValueState("Error");
                        isErr = true;
                }
            });
            return isErr;
        },
        
		onSubmitDialogPress: function (action) {
			var subDiagMdl = this.getView().getModel("submitDialogMdl"); 
			switch (action) {
				case 'A':
					var sNote = "Confirm";
					subDiagMdl.setProperty("/action","A");		
					break;
				case 'C':
					sNote = "Decline";
					subDiagMdl.setProperty("/action","C");	
					break;
				case 'O':	
					sNote = "ReturntoOH"	;
					subDiagMdl.setProperty("/action","O");	
					break;
				case 'E':
					sNote = "returnToEmployee"	;
					subDiagMdl.setProperty("/action","E");	
				default:
					break;
			}

			if (!this.oSubmitDialog) {
				this.oSubmitDialog = new Dialog({
					type: sap.m.DialogType.Message,
					title: this._oBundle.getText("Confirm"),
					content: [
						new sap.m.Label({
							text: "",
							labelFor: "submissionNote"
						}),
						new sap.m.TextArea("submissionNote", {
							width: "100%",
							placeholder: "Add note",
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
							var userAction = this.getView().getModel("submitDialogMdl").getProperty("/action")
							this.getView().getModel("formMdl").setProperty("/UserAction",userAction);
							this.getView().getModel("formMdl").setProperty("/Commnt",sText);
							this.oSubmitDialog.close();
							this.onSubmit(userAction);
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
				this.getView().addDependent(this.oSubmitDialog);
			}
			this.oSubmitDialog.setTitle(this._oBundle.getText(sNote));
			this.oSubmitDialog.getContent()[0].setText(this._oBundle.getText(sNote));
			this.oSubmitDialog.open();
		},
        
		onSubmit:function(){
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
                    var sMessage = that._oBundle.getText("success");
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
        onConfirmPress: function(){
            this.onSubmitDialogPress('A');        			
        },
		onDeclinePress:function(){
            this.onSubmitDialogPress('C');
		},
		onReturnOHPress:function(){
            this.onSubmitDialogPress('O');
		},
		onReturnEmpPress:function(){
            this.onSubmitDialogPress('E');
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
