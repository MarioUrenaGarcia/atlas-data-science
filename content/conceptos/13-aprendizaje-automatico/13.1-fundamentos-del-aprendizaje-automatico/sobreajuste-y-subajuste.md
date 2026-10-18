---
id: sobreajuste-y-subajuste
titulo: Sobreajuste y subajuste
titulo_en: Overfitting and underfitting
alias:
  - sobreentrenamiento
  - overfitting
  - underfitting
modulo: 13
submodulo: '13.1'
orden: 11
nivel: basico
prerrequisitos:
  - generalizacion
relaciones:
  - tipo: relacionado
    id: dilema-sesgo-varianza
etiquetas:
  - sobreajuste
  - subajuste
  - complejidad
  - error de prueba
  - polinomios
resumen: >
  Subajuste es usar un modelo demasiado simple para captar la forma de los datos; sobreajuste es usar uno
  tan flexible que aprende también el ruido. Ambos producen error alto en datos nuevos.
formula: '\text{subajuste: } \hat R_n \text{ alto y } R \text{ alto}, \qquad \text{sobreajuste: } \hat R_n \text{ bajo y } R \gg \hat R_n'
visualizacion:
  componente: BiasVarianceViz
  parametros:
    modo: ajuste
    objetivo: cuadratica
    valores:
      grado: 1
      n: 15
      ruido: 0.15
    casos:
      - nombre: 'Recta para una parábola'
        descripcion: 'El proceso tiene forma de parábola: una recta no puede seguir la curva: su error de entrenamiento ya es alto, señal de que el problema es el modelo y no la muestra.'
        valores: {grado: 1, n: 15, ruido: 0.15}
      - nombre: 'Grado adecuado'
        descripcion: 'Con grado 2 el polinomio tiene la forma del proceso: los dos errores quedan cerca del ruido.'
        valores: {grado: 2, n: 15, ruido: 0.15}
      - nombre: 'Grado excesivo'
        descripcion: 'Con grado 11 el polinomio persigue cada punto: el error de entrenamiento casi desaparece y el de prueba se dispara, sobre todo en los extremos.'
        valores: {grado: 11, n: 15, ruido: 0.15}
referencias:
  - clave: james-isl
  - clave: hastie-esl
  - clave: goodfellow
publicado: true
---

## Intuición

La distancia que recorre un auto al frenar crece aproximadamente con el cuadrado de su velocidad. Con unas cuantas mediciones se quiere una regla para predecirla. Si se usa una recta, la regla es demasiado simple: subestima la distancia a velocidades altas y la sobreestima en las bajas, tanto en las mediciones conocidas como en las nuevas. Eso es subajuste: el modelo no tiene la forma necesaria para describir el proceso.

En el otro extremo, un polinomio de grado alto puede pasar por todas las mediciones. Parece perfecto, pero entre una medición y otra hace curvas que no existen en la realidad, porque se ajustó también a los pequeños errores de cada medición. Ante una velocidad nueva, sobre todo fuera del rango medido, predice valores absurdos. Eso es sobreajuste: el modelo memorizó el ruido.

Entre ambos está el modelo con la flexibilidad justa. Una señal práctica para distinguir los tres casos es comparar los errores: en el subajuste el error de entrenamiento ya es alto; en el sobreajuste el de entrenamiento es bajo y el de prueba mucho mayor.

## Definición

:::definicion[Subajuste y sobreajuste]
Sea $\hat f_d$ la regla elegida por minimización del riesgo empírico dentro de una familia de complejidad $d$, como los polinomios de grado $d$. Se dice que hay **subajuste** cuando una familia más flexible tendría menor riesgo $R$, y que el error de entrenamiento $\hat R_n(\hat f_d)$ es alto porque la familia no contiene reglas cercanas a la regla óptima. Hay **sobreajuste** cuando una familia más simple tendría menor riesgo, aunque la regla actual tenga menor error de entrenamiento: $\hat R_n(\hat f_d)$ es bajo pero $R(\hat f_d)$ es alto.
:::

El grado $d^{*}$ con menor error de prueba separa ambas zonas: $d < d^{*}$ es subajuste y $d > d^{*}$ es sobreajuste. Ese grado depende de la forma del proceso, del ruido y del número de datos.

:::nota[Qué representa cada elemento]
- $x$ = la velocidad del auto; $y$ = la distancia de frenado medida, con error de medición.
- $\hat f_d$ = el polinomio de grado $d$ que mejor se ajusta a las mediciones.
- Puntos de prueba = mediciones nuevas, que deciden si el ajuste es bueno.
:::

:::nota[Qué hace cada parámetro]
- **$d$, grado del polinomio:** la flexibilidad. Si aumenta, el error de entrenamiento baja siempre; el de prueba baja hasta $d^{*}$ y luego sube.
- **$n$, puntos de entrenamiento:** si aumenta, el sobreajuste se atenúa y el grado óptimo puede crecer.
- **$\sigma$, ruido:** si aumenta, hay más ruido que memorizar y el sobreajuste aparece en grados menores.
- **$\lambda$, penalización:** si aumenta, frena las oscilaciones de los grados altos.
:::

:::nota[Qué significa cada símbolo]
- $\hat f_d$: polinomio ajustado de grado $d$; $d^{*}$: grado con menor error de prueba.
- $\hat R_n$: error de entrenamiento; $R$: error en datos nuevos; $n$: número de mediciones.
:::

## Cómo usar la visualización

La función verdadera, punteada, es una parábola. Los puntos oscuros son las mediciones de entrenamiento y los claros, 200 de prueba. La curva naranja es el polinomio ajustado. El panel da los dos errores, su diferencia, el mejor grado para estos datos y un diagnóstico: subajuste si el grado es menor que el mejor, sobreajuste si es mayor. La reproducción sube el grado de uno en uno.

Empieza con la recta y observa que falla de forma sistemática. Pasa a grado 2 y compara los errores con el ruido. Sube a grado 11 y observa las oscilaciones en los extremos y el error de prueba.

## Ejemplo

Se miden cuatro frenadas con velocidad $x$ en decenas de km/h y distancia $y$ en decenas de metros: $(0, 0.1)$, $(1, 0.9)$, $(2, 4.2)$ y $(3, 8.8)$. El proceso real es $y = x^2$ más ruido. Se prueban tres grados y se evalúan en $x = 1.5$, $2.5$ y $4$, donde los valores reales son $2.25$, $6.25$ y $16$.

1. Grado 1: $\hat f = -0.91 + 2.94x$. Error de entrenamiento $0.92$. Predice $3.5$, $6.44$ y $10.85$; error de prueba $9.37$, dominado por $x = 4$. Subajuste.
2. Grado 2: $\hat f = 0.04 + 0.09x + 0.95x^2$. Error de entrenamiento $0.018$. Predice $2.31$, $6.20$ y $15.6$; error de prueba $0.055$. Buen ajuste.
3. Grado 3: el polinomio $\hat f = 0.1 - 0.85x + 1.85x^2 - 0.2x^3$ pasa por los cuatro puntos; error de entrenamiento 0.
4. Grado 3 en prueba: predice $2.31$, $6.41$ y $13.5$; error de prueba $2.09$, casi cuarenta veces el del grado 2.
5. El error de entrenamiento bajó en cada paso, de $0.92$ a $0.018$ y a 0; el de prueba bajó y después subió. El grado adecuado es el 2.

:::figura[Grado adecuado: con grado 2 el polinomio coincide casi con la parábola y los errores de entrenamiento y de prueba quedan cerca del ruido.]{componente="BiasVarianceViz"}
```yaml
modo: ajuste
objetivo: cuadratica
valores:
  grado: 2
  n: 15
  ruido: 0.15
```
:::

## Propiedades

- **El entrenamiento siempre mejora:** en familias anidadas, más flexibilidad nunca aumenta el error de entrenamiento.
- **Forma de U en prueba:** el error de prueba como función de la complejidad suele bajar, alcanzar un mínimo y subir.
- **Depende de n:** con más datos, el sobreajuste se atenúa y conviene una familia más flexible.
- **Depende del ruido:** si los datos son exactos, una regla muy flexible no sobreajusta, porque no hay ruido que memorizar.
- **Extremos vulnerables:** los polinomios de grado alto oscilan sobre todo cerca de los bordes de los datos, donde hay menos puntos que los sujeten.

:::figura[Curvas de error: promediadas sobre 30 conjuntos, el error de entrenamiento solo baja con el grado mientras el de prueba forma una U; la zona sombreada izquierda es subajuste y la derecha sobreajuste.]{componente="BiasVarianceViz"}
```yaml
modo: curvas
objetivo: cuadratica
valores:
  grado: 2
  n: 20
  ruido: 0.15
  promedio: 1
```
:::

## Errores comunes

- **Elegir el modelo con menor error de entrenamiento.** Ese criterio siempre premia al más flexible y lleva al sobreajuste.
- **Pensar que el sobreajuste solo ocurre con modelos grandes.** Con pocos datos, incluso un modelo modesto puede sobreajustar.
- **Confundir subajuste con ruido.** Si el error de entrenamiento es alto pero el modelo tiene la forma correcta, la causa puede ser el ruido, no la falta de flexibilidad.
- **Juzgar solo dentro del rango de los datos.** Un modelo sobreajustado puede verse bien entre los puntos y fallar mucho fuera de ellos.

:::figura[Grado excesivo: con grado 11 y 15 mediciones la curva pasa casi por todos los puntos y se dispara cerca de los extremos.]{componente="BiasVarianceViz"}
```yaml
modo: ajuste
objetivo: cuadratica
valores:
  grado: 11
  n: 15
  ruido: 0.15
```
:::

## Conexiones

Son las dos formas en que falla la [[generalizacion]]. El [[dilema-sesgo-varianza]] explica el subajuste como exceso de sesgo y el sobreajuste como exceso de varianza. La flexibilidad que los separa se mide con la [[capacidad-de-un-modelo]], y la [[regularizacion-concepto-general|regularización]] es la herramienta para controlarla. Detectarlos exige comparar el error de entrenamiento con el error en datos nuevos, como en la [[minimizacion-del-riesgo-empirico]].

## Formulario

:::formula[Polinomio de grado d]
$$
\hat f_d(x) = \sum_{j=0}^{d} w_j x^{j}
$$

- $d$: grado; $w_j$: coeficientes ajustados por mínimos cuadrados; $x$: entrada.
:::

:::formula[Diagnóstico por errores]
$$
\text{subajuste: } \hat R_n \text{ alto}, \qquad \text{sobreajuste: } \hat R_n \text{ bajo y } \hat R_n \ll R
$$

- $\hat R_n$: error de entrenamiento; $R$: error en datos nuevos.
:::

:::formula[Grado óptimo]
$$
d^{*} = \arg\min_{d} R(\hat f_d)
$$

- $d^{*}$: grado con menor error en datos nuevos; $R(\hat f_d)$: error de prueba del polinomio de grado $d$.
:::
