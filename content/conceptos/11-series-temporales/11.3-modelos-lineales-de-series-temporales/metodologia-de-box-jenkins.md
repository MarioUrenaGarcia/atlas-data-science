---
id: metodologia-de-box-jenkins
titulo: Metodología de Box-Jenkins
titulo_en: Box-Jenkins methodology
alias:
  - ciclo de Box y Jenkins
  - identificación, estimación y diagnóstico
modulo: 11
submodulo: '11.3'
orden: 8
nivel: intermedio
prerrequisitos:
  - modelo-arima
  - prueba-de-ljung-box
etiquetas:
  - modelado
  - proceso iterativo
  - diagnóstico
  - ARIMA
resumen: >
  La metodología de Box-Jenkins construye un ARIMA en ciclos de cuatro pasos: transformar y diferenciar hasta la
  estacionariedad, identificar órdenes con ACF y PACF, estimar, y diagnosticar los residuos antes de pronosticar.
formula: '\text{identificar} \to \text{estimar} \to \text{diagnosticar} \to \text{pronosticar}'
visualizacion:
  componente: ARMAGenerator
  parametros:
    modo: box-jenkins
    phi: -0.4
    n: 200
referencias:
  - clave: shumway-stoffer
  - clave: hyndman-fpp
publicado: true
---

## Intuición

Box y Jenkins propusieron en los años setenta una receta para construir modelos de series que todavía se enseña porque ordena el trabajo en preguntas concretas. Primero: ¿la serie es estacionaria? Si no, se transforma y se diferencia. Segundo: mirando la ACF y la PACF de la serie estacionaria, ¿qué órdenes AR y MA son plausibles? Tercero: se estiman los coeficientes de esos candidatos. Cuarto: ¿los residuos se parecen al ruido blanco? Si no, se vuelve al paso dos con lo que los residuos enseñan.

La idea clave es que el modelo se construye por aproximaciones sucesivas, y que los residuos son la guía. Un pico en la ACF de los residuos en el rezago 12 indica que falta un término estacional; una autocorrelación en el rezago 1 indica que falta un AR o un MA de orden 1. Cuando los residuos ya no tienen estructura, el modelo está listo para pronosticar. Hoy los criterios de información y la selección automática hacen buena parte del trabajo, pero el diagnóstico sigue siendo indispensable.

## Definición

:::definicion[Metodología de Box-Jenkins]
1. **Preparación:** transformar para estabilizar la varianza y elegir $d$ y $D$ con gráficas y pruebas de raíz unitaria.
2. **Identificación:** proponer $(p, q)$ y $(P, Q)$ a partir de la ACF y la PACF de la serie diferenciada, o de criterios de información.
3. **Estimación:** ajustar los candidatos por máxima verosimilitud y comparar su AICc.
4. **Diagnóstico:** verificar que los residuos sean ruido blanco (correlograma, prueba de Ljung-Box) y aproximadamente normales; si no, volver al paso 2.
5. **Pronóstico:** usar el modelo aceptado para pronosticar con intervalos.
:::

:::nota[Qué significa cada símbolo]
- $d$, $D$: órdenes de diferenciación ordinaria y estacional.
- $p$, $q$: órdenes AR y MA; $P$, $Q$: sus versiones estacionales.
- AICc: criterio de información de Akaike corregido.
:::

## Cómo usar la visualización

Se simula una serie ARIMA(1,1,0) con el coeficiente $\phi$ y la longitud $n$ de los controles, y la barra de pasos recorre el ciclo. Preparación: la serie y su correlograma. Diferenciación: la primera diferencia con su ACF y su PACF. Estimación: la tabla de AICc de los ARIMA$(p, 1, q)$ con $p, q \le 2$, con el menor resaltado. Diagnóstico: los residuos del modelo elegido, su correlograma y la prueba de Ljung-Box. La fórmula del encabezado resume la cifra clave de cada etapa.

Experimentos sugeridos: con $\phi = -0.4$, ver una PACF de la diferencia con una sola barra negativa; cambiar a $\phi = 0.5$ y ver que la barra se vuelve positiva; reducir $n$ a 60 y observar que el modelo elegido cambia más con la semilla.

## Ejemplo

Una serie de 120 datos con tendencia y sin estacionalidad.

1. La ACF decae muy despacio, con $r_1 = 0.969$ y $r_{10} = 0.626$: se diferencia una vez ($d = 1$).
2. En la serie diferenciada, la PACF vale $0.516$ en el rezago 1 y $-0.039$ en el 2, y la ACF decae: se propone ARIMA(1,1,0); como alternativas, ARIMA(0,1,1) y ARIMA(1,1,1).
3. AICc: 361.8, 368.2 y 364.6. Se elige ARIMA(1,1,0).
4. Los residuos dan $Q = 6.44$ con 9 grados de libertad en la prueba de Ljung-Box ($h = 10$), valor p 0.696: se aceptan como ruido blanco.

:::figura[La serie del ejemplo: r₁ = 0.969 en la serie, PACF de la diferencia de 0.516 y -0.039, AICc mínimo 361.8 de ARIMA(1,1,0) y valor p de Ljung-Box 0.696.]{componente="ARMAGenerator"}
```yaml
modo: box-jenkins
phi: 0.5
n: 120
semilla: 1
```
:::

## Propiedades

- **Iterativa.** Cada diagnóstico fallido sugiere el siguiente candidato.
- **Parsimonia.** Entre modelos con residuos aceptables, se prefiere el de menos parámetros.
- **Complementaria a la selección automática.** Los algoritmos automáticos aplican los mismos pasos con criterios fijos.

## Errores comunes

- **Saltarse el diagnóstico.** Un buen AICc no garantiza residuos sin estructura.
- **Diferenciar para que la ACF "se vea bien" sin revisar pruebas.** Lleva a sobrediferenciar.
- **Elegir órdenes mirando solo un rezago.** El patrón completo de ACF y PACF es lo que informa.

## Conexiones

Organiza el ajuste del [[modelo-arima]] y el [[modelo-sarima]] mediante la [[identificacion-de-ordenes-con-acf-y-pacf]], la [[estimacion-de-modelos-arima]] y el [[diagnostico-de-residuos-en-series-temporales]], con la [[prueba-de-ljung-box]] como herramienta central. La [[seleccion-automatica-de-arima]] la automatiza.

## Formulario

:::formula[Ciclo de Box-Jenkins]
$$
\text{identificar} \to \text{estimar} \to \text{diagnosticar} \to \text{pronosticar}
$$

- Se repite desde la identificación mientras el diagnóstico encuentre estructura en los residuos.
:::
