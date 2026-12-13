---
id: multicolinealidad
titulo: Multicolinealidad
titulo_en: Multicollinearity
alias:
  - colinealidad
  - predictores correlacionados
modulo: 8
submodulo: '8.2'
orden: 15
nivel: intermedio
prerrequisitos:
  - inferencia-sobre-los-coeficientes
  - regresion-lineal-multiple-en-forma-matricial
  - correlacion-de-pearson
  - numero-de-condicion
etiquetas:
  - predictores correlacionados
  - varianza de los coeficientes
  - inestabilidad
  - regresión múltiple
  - diagnóstico
resumen: >
  Cuando los predictores están muy correlacionados, los datos no pueden separar sus efectos: los coeficientes
  individuales se vuelven muy variables, aunque su combinación y las predicciones sigan bien estimadas.
formula: '\operatorname{Var}(\hat{\beta}_j) = \frac{\sigma^2}{(n - 1)\, s_j^2} \cdot \frac{1}{1 - R_j^2}'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: multicolinealidad
    valores:
      rho: 0.9
      n: 40
      ruido: 1
    casos:
      - nombre: 'Predictores muy correlacionados'
        descripcion: 'Con correlación 0.9, la nube de estimaciones se estira a lo largo de la recta b₁ + b₂ = 2.'
        valores: {rho: 0.9, n: 40, ruido: 1}
      - nombre: 'Predictores independientes'
        descripcion: 'Con correlación 0, la nube es redonda y cada coeficiente se estima con la misma precisión.'
        valores: {rho: 0, n: 40, ruido: 1}
      - nombre: 'Casi duplicados'
        descripcion: 'Con correlación 0.99, las estimaciones individuales llegan a tener signo contrario al verdadero.'
        valores: {rho: 0.99, n: 40, ruido: 1}
referencias:
  - clave: james-isl
    capitulo: '3.3'
  - clave: hastie-esl
publicado: true
---

## Intuición

Un estudio quiere separar el efecto de la estatura y el del largo del brazo sobre el alcance de lanzamiento. Las personas altas suelen tener brazos largos, así que en los datos las dos variables suben juntas. Si el alcance aumenta, ¿fue por la estatura o por el brazo? Los datos casi no contienen casos donde una cambie y la otra no, así que no pueden contestarlo con precisión.

Eso es la **multicolinealidad**: predictores tan relacionados entre sí que sus efectos individuales quedan mal determinados. La suma de los dos efectos sí se estima bien, porque en los datos se mueven juntos; lo que no se sabe es cómo repartirla. Muestras distintas reparten de forma distinta: en una sale casi todo para la estatura, en otra para el brazo, a veces con un signo negativo absurdo.

El modelo no está mal especificado y las predicciones siguen siendo buenas dentro del rango de los datos. El problema es de información: los coeficientes individuales tienen varianza grande.

## Definición

Hay **multicolinealidad** cuando una columna de la matriz de diseño se puede aproximar bien como combinación lineal de las demás. Su efecto en la varianza del coeficiente $j$ es

$$\operatorname{Var}(\hat{\beta}_j) = \frac{\sigma^2}{(n - 1)\, s_j^2} \cdot \frac{1}{1 - R_j^2},$$

donde $\sigma^2$ es la varianza del error, $n$ el número de observaciones, $s_j^2$ la varianza muestral del predictor $x_j$ y $R_j^2$ la $R^2$ de la regresión de $x_j$ sobre los demás predictores. El primer factor es la varianza que tendría con predictores no correlacionados; el segundo, $1/(1 - R_j^2)$, es el [[factor-de-inflacion-de-la-varianza-vif|factor de inflación de la varianza]].

Con dos predictores, $R_j^2 = \rho^2$, el cuadrado de su correlación. Si la dependencia es exacta, $R_j^2 = 1$, $\mathbf{X}^\top\mathbf{X}$ es singular y los coeficientes no están determinados; ese caso extremo es la colinealidad perfecta. En términos numéricos, la multicolinealidad se refleja en un [[numero-de-condicion]] grande de $\mathbf{X}^\top\mathbf{X}$.

## Cómo usar la visualización

Cada punto es una muestra de $n$ observaciones con dos predictores estandarizados, ambos con coeficiente verdadero 1, y su posición es la pareja de estimaciones $(b_1, b_2)$; el círculo negro marca los valores verdaderos y la línea punteada la recta $b_1 + b_2 = 2$. El panel compara la desviación de $b_1$ entre muestras con la de la suma $b_1 + b_2$ y cuenta las muestras con prueba $F$ global significativa y $b_1$ no significativo. Los controles fijan la correlación, el tamaño de muestra y el ruido. La reproducción agrega muestras.

Mueve la correlación de 0 a 0.99 y observa cómo la nube redonda se estira a lo largo de la recta. Sube $n$ con correlación alta y mira cuánto se encoge.

## Ejemplo

Dos predictores estandarizados ($s_1^2 = s_2^2 = 1$) con $n = 41$ observaciones y error de varianza $\sigma^2 = 1$.

1. Sin correlación: $\operatorname{Var}(\hat{\beta}_1) = 1/(40 \times 1) = 0.025$; desviación estándar 0.158.
2. Con $\rho = 0.9$: $R_1^2 = 0.81$ y el factor de inflación es $1/(1 - 0.81) = 5.26$.
3. La varianza sube a $0.025 \times 5.26 = 0.132$ y la desviación estándar a 0.363, 2.29 veces más.
4. Un intervalo de 95 % para $\beta_1$, de ancho aproximado $\pm 2 \times 0.363 = \pm 0.73$, puede incluir el cero aunque $\beta_1 = 1$.
5. La suma $\hat{\beta}_1 + \hat{\beta}_2$ tiene varianza $\frac{\sigma^2}{n - 1}\cdot\frac{2}{1 + \rho} = \frac{2}{40 \times 1.9} = 0.026$, desviación 0.162: la correlación casi no la afecta.

:::figura[Muchos datos compensan: con correlación 0.9 y 200 observaciones, la desviación de b₁ entre muestras baja a 0.178; la nube sigue estirada, pero más chica.]{componente="RegressionPlayground"}
```yaml
modo: multicolinealidad
valores:
  rho: 0.9
  n: 200
  ruido: 1
```
:::

## Propiedades

- **No sesga los estimadores:** mínimos cuadrados sigue siendo insesgado; solo crece la varianza.
- **Combinaciones bien estimadas:** las combinaciones de coeficientes en la dirección en que los predictores varían juntos, como $\beta_1 + \beta_2$, conservan buena precisión.
- **Predicciones estables dentro del rango:** las predicciones en valores de $x$ parecidos a los observados no se ven afectadas; fuera de ese patrón, sí.
- **F global significativa sin $t$ significativas:** el conjunto de predictores explica la respuesta, pero ninguno por separado alcanza significancia.
- **Remedios:** recolectar datos donde los predictores varíen por separado, combinar las variables, quitar una o usar regularización como la regresión ridge.

:::figura[Predictores independientes: con correlación 0, la nube de estimaciones es redonda y la desviación de b₁ entre muestras es 0.150; ningún eje de la nube domina.]{componente="RegressionPlayground"}
```yaml
modo: multicolinealidad
valores:
  rho: 0
  n: 40
  ruido: 1
```
:::

## Errores comunes

- **Quitar un predictor solo porque su $t$ no es significativa.** Con multicolinealidad, su información está compartida; quitarlo cambia la interpretación del otro y puede sesgarlo si ambos importan.
- **Detectarla solo con correlaciones de pares.** Un predictor puede ser casi combinación de varios otros sin una correlación alta con ninguno; el VIF lo detecta.
- **Creer que invalida el modelo.** Si el objetivo es predecir dentro del rango de los datos, la multicolinealidad apenas importa.
- **Interpretar signos contrarios a lo esperado como hallazgos.** Con correlación alta, un coeficiente negativo puede ser solo variabilidad de muestreo.

:::figura[Casi duplicados: con correlación 0.99, la desviación de b₁ entre muestras llega a 1.20 y en 88 de 100 muestras la prueba F global rechaza mientras b₁ no es significativo.]{componente="RegressionPlayground"}
```yaml
modo: multicolinealidad
valores:
  rho: 0.99
  n: 40
  ruido: 1
```
:::

## Conexiones

La multicolinealidad agranda los errores estándar de la [[inferencia-sobre-los-coeficientes]] y se mide con el [[factor-de-inflacion-de-la-varianza-vif]]. Su caso exacto es la [[trampa-de-las-variables-dummy]], y numéricamente se manifiesta en un [[numero-de-condicion]] alto. Explica por qué la [[prueba-f-global]] puede rechazar sin que ninguna prueba individual lo haga. Las [[pruebas-f-parciales]] permiten probar en bloque predictores correlacionados.

## Formulario

:::formula[Varianza de un coeficiente]
$$
\operatorname{Var}(\hat{\beta}_j) = \frac{\sigma^2}{(n - 1)\, s_j^2} \cdot \frac{1}{1 - R_j^2}
$$

- $\hat{\beta}_j$: estimador del coeficiente del predictor $j$.
- $\sigma^2$: varianza del error.
- $n$: número de observaciones.
- $s_j^2$: varianza muestral del predictor $x_j$.
- $R_j^2$: $R^2$ de la regresión de $x_j$ sobre los demás predictores.
:::

:::formula[Dos predictores estandarizados]
$$
\operatorname{Var}(\hat{\beta}_1) = \frac{\sigma^2}{n - 1}\cdot\frac{1}{1 - \rho^2}
$$

- $\rho$: correlación entre los dos predictores.
- $\sigma^2$, $n$: varianza del error y número de observaciones.
:::

:::formula[Varianza de la suma de coeficientes]
$$
\operatorname{Var}(\hat{\beta}_1 + \hat{\beta}_2) = \frac{\sigma^2}{n - 1}\cdot\frac{2}{1 + \rho}
$$

- $\hat{\beta}_1 + \hat{\beta}_2$: suma de los dos coeficientes estimados.
- $\rho$: correlación entre los predictores estandarizados.
:::
