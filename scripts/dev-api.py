#!/usr/bin/env python3
"""Cloud helper: read a private env file without printing its values."""
import os,pathlib
root=pathlib.Path(__file__).resolve().parent.parent
p=pathlib.Path(os.environ.get('EXAMCOACH_DB_ENV','/workspace/examcoach-local.env'))
values=dict(line.split('=',1) for line in p.read_text().splitlines() if '=' in line and not line.startswith('#'))
os.environ.update({'ASPNETCORE_ENVIRONMENT':'Development','ASPNETCORE_URLS':'http://127.0.0.1:'+os.environ.get('EXAMCOACH_PORT','5080'),'ConnectionStrings__Default':f"Host=127.0.0.1;Database={os.environ.get('EXAMCOACH_DB',values['POSTGRES_DB'])};Username={values['POSTGRES_USER']};Password={values['POSTGRES_PASSWORD']}",'DOTNET_CLI_HOME':'/workspace/.dotnet-home','NUGET_PACKAGES':'/workspace/.nuget/packages','DOTNET_ROOT':'/workspace/tools/dotnet','StoragePath':str(root/('backend/storage-test' if os.environ.get('EXAMCOACH_DB') else 'backend/storage')),'SeedWorkbook':str(root/'data/KPSS_2028_GK_Takip_V5.xlsx'),'Logging__LogLevel__Microsoft.EntityFrameworkCore':'Warning','Logging__LogLevel__Default':'Warning'})
os.chdir(root/'backend')
os.execv('/workspace/tools/dotnet/dotnet',['dotnet','run','--no-launch-profile','--no-restore','--no-build'])
