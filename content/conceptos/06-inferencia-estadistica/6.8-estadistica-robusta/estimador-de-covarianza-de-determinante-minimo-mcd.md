---
id: estimador-de-covarianza-de-determinante-minimo-mcd
titulo: Estimador de covarianza de determinante mínimo (MCD)
titulo_en: Minimum covariance determinant estimator
alias:
  - MCD
  - FastMCD
  - covarianza robusta
modulo: 6
submodulo: '6.8'
orden: 9
nivel: avanzado
prerrequisitos:
  - punto-de-quiebre
  - distancia-de-mahalanobis-en-la-normal-multivariada
  - matriz-de-covarianza
etiquetas:
  - robustez
  - multivariado
  - covarianza
  - detección de atípicos
resumen: >
  Estima la media y la covarianza con el subconjunto de h observaciones cuya matriz de covarianza tiene
  el menor determinante; resiste hasta casi la mitad de datos contaminados y permite detectar atípicos multivariados.
formula: '\hat{H} = \arg\min_{|H| = h} \det \hat{\boldsymbol{\Sigma}}_H'
visualizacion:
  componente: RobustnessLab
  parametros:
    modo: mcd
    atipicos: 0.2
    h: 0.75
referencias:
  - clave: hastie-esl
  - clave: murphy
publicado: true
---

## Intuición

En un registro de estatura y peso de 60 adultos, a una de cada cinco personas le capturaron el peso en libras en lugar de kilogramos. Esos puntos no son extremos en ninguna de las dos variables por separado; lo raro es la combinación: pesos altos para estaturas normales. Para detectarlos hace falta la distancia de Mahalanobis, que mide qué tan lejos está un punto de la nube teniendo en cuenta su forma. Pero si la media y la covarianza se calculan con todos los datos, los errores estiran la elipse hacia ellos y su distancia sale pequeña: se esconden.

El MCD busca la parte más compacta de la nube: de todos los subconjuntos de $h$ personas, el de elipse más pequeña, es decir, de covarianza con menor determinante. Con la media y la covarianza de ese subconjunto se calculan distancias robustas, y los errores quedan claramente fuera. El algoritmo rápido parte de un subconjunto al azar y aplica pasos C: se queda con las $h$ personas más cercanas a la elipse actual y repite. Cada paso reduce el determinante.

## Definición

:::definicion[Determinante mínimo de covarianza]
Sean $\mathbf{x}_1, \dots, \mathbf{x}_n \in \mathbb{R}^p$ y $h$ con $\lfloor (n + p + 1)/2 \rfloor \le h \le n$. Para un subconjunto $H$ de $h$ índices, sean $\hat{\boldsymbol{\mu}}_H$ y $\hat{\boldsymbol{\Sigma}}_H$ su media y su covarianza. El estimador MCD es
$$
\hat{H} = \arg\min_{|H| = h} \det \hat{\boldsymbol{\Sigma}}_H,\qquad (\hat{\boldsymbol{\mu}}_{\text{MCD}}, \hat{\boldsymbol{\Sigma}}_{\text{MCD}}) = (\hat{\boldsymbol{\mu}}_{\hat{H}},\ c\,\hat{\boldsymbol{\Sigma}}_{\hat{H}}),
$$
con un factor $c$ que lo hace consistente bajo normalidad. Un **paso C** a partir de $H$ calcula $d_i^2 = (\mathbf{x}_i - \hat{\boldsymbol{\mu}}_H)^\top \hat{\boldsymbol{\Sigma}}_H^{-1}(\mathbf{x}_i - \hat{\boldsymbol{\mu}}_H)$ y toma como nuevo $H$ los $h$ índices de menor $d_i^2$; cumple $\det \hat{\boldsymbol{\Sigma}}_{H_{\text{nuevo}}} \le \det \hat{\boldsymbol{\Sigma}}_H$.
:::

:::nota[Qué significa cada símbolo]
- $\mathbf{x}_i$: observación $i$ (vector de $p$ variables); $n$: número de observaciones; $h$: tamaño del subconjunto.
- $H$: conjunto de índices; $\hat{\boldsymbol{\mu}}_H$, $\hat{\boldsymbol{\Sigma}}_H$: media y covarianza del subconjunto; $\det$: determinante.
- $c$: factor de consistencia; $d_i^2$: distancia de Mahalanobis al cuadrado; $\lfloor \cdot \rfloor$: parte entera.
:::

## Cómo usar la visualización

Cada punto es una persona; los de anillo ámbar tienen el peso capturado en libras. La elipse roja punteada contiene el 97.5 % de una normal con la media y la covarianza de todos los datos; la azul, la del subconjunto actual del MCD, cuyos puntos se dibujan en azul. En cada paso C el subconjunto cambia a las personas más cercanas a la elipse actual, y el encabezado muestra cómo baja el determinante.

Experimentos sugeridos:

1. Seguir los pasos C desde el subconjunto inicial al azar: la elipse azul se encoge y se aleja de los errores.
2. Comparar las lecturas de errores detectados: la elipse clásica deja dentro a casi todos.
3. Subir la contaminación al 45 % con $h/n = 0.75$: el subconjunto ya no cabe en los datos buenos y el MCD se rompe.

## Ejemplo

Determinante y área de la elipse en dos dimensiones, para un subconjunto con desviaciones de estatura 8 cm, de peso 10 kg y correlación 0.7:

1. $\hat{\boldsymbol{\Sigma}} = \begin{pmatrix} 64 & 56 \\ 56 & 100 \end{pmatrix}$, porque $0.7 \times 8 \times 10 = 56$.
2. $\det \hat{\boldsymbol{\Sigma}} = 6400 - 3136 = 3264$.
3. El área de la elipse de nivel $c^2$ es $\pi c^2 \sqrt{\det \hat{\boldsymbol{\Sigma}}}$; al 97.5 %, $c^2 = 7.38$ y el área es $\pi \times 7.38 \times 57.1 = 1324$, en unidades de cm × kg.
4. Si se agrega una persona con el peso en libras, la covarianza crece en la dirección del peso, el determinante aumenta y la elipse se estira hacia ella: minimizar el determinante equivale a buscar la elipse de menor área.

:::figura[Cuarenta y cinco por ciento de pesos en libras con h/n = 0.75: no existe un subconjunto de 45 personas sin errores y la elipse robusta se estira hacia ellos.]{componente="RobustnessLab"}
```yaml
modo: mcd
atipicos: 0.45
h: 0.75
```
:::

## Propiedades

- **Punto de quiebre** $(n - h + 1)/n$; con $h \approx n/2$ alcanza casi 50 %.
- **Equivariancia afín:** si los datos se transforman linealmente, las estimaciones se transforman igual.
- **Eficiencia baja con $h = n/2$;** en la práctica se usa un paso de reponderación: se descartan los puntos con distancia robusta grande y se recalcula la media y la covarianza clásicas con el resto.
- **Detección de atípicos:** los puntos con $d_i^2 > \chi^2_{p,\,0.975}$ respecto al MCD se señalan como atípicos.
- **Algoritmo FastMCD:** muchos inicios al azar, pocos pasos C en cada uno y se conserva el mejor determinante.

:::figura[Sin errores de captura y h/n = 0.5: el MCD usa solo la mitad de los datos y su elipse es más ruidosa que la clásica, el costo en eficiencia de un punto de quiebre alto.]{componente="RobustnessLab"}
```yaml
modo: mcd
atipicos: 0
h: 0.5
```
:::

## Errores comunes

- **Detectar atípicos multivariados variable por variable.** Los pesos en libras no son extremos en peso ni en estatura por separado.
- **Usar las distancias de Mahalanobis clásicas para buscar atípicos.** Los atípicos inflan la covarianza y se esconden (efecto de enmascaramiento).
- **Elegir $h$ demasiado grande.** Si $h$ supera el número de datos buenos, el estimador se rompe.

:::figura[Diez por ciento de errores: incluso pocos datos en libras inclinan la elipse clásica, mientras la robusta queda sobre la nube principal.]{componente="RobustnessLab"}
```yaml
modo: mcd
atipicos: 0.1
h: 0.75
```
:::

## Conexiones

Estima de forma robusta la [[matriz-de-covarianza]] y con ella la [[distancia-de-mahalanobis]]. Su [[punto-de-quiebre]] se controla con $h$, como el recorte de la [[media-recortada]].

## Formulario

:::formula[Estimador MCD]
$$
\hat{H} = \arg\min_{|H| = h} \det \hat{\boldsymbol{\Sigma}}_H
$$

- $H$: subconjunto de $h$ observaciones; $\hat{\boldsymbol{\Sigma}}_H$: su covarianza; $\det$: determinante.
:::

:::formula[Paso C]
$$
d_i^2 = (\mathbf{x}_i - \hat{\boldsymbol{\mu}}_H)^\top \hat{\boldsymbol{\Sigma}}_H^{-1}(\mathbf{x}_i - \hat{\boldsymbol{\mu}}_H),\qquad H_{\text{nuevo}} = \{h \text{ índices con menor } d_i^2\}
$$

- $d_i^2$: distancia de Mahalanobis al cuadrado; $\hat{\boldsymbol{\mu}}_H$: media del subconjunto; $\hat{\boldsymbol{\Sigma}}_H^{-1}$: inversa de su covarianza.
:::

:::formula[Punto de quiebre]
$$
\varepsilon^{*} = \frac{n - h + 1}{n}
$$

- $n$: número de observaciones; $h$: tamaño del subconjunto.
:::

:::formula[Área de una elipse de covarianza en el plano]
$$
A = \pi c^2 \sqrt{\det \boldsymbol{\Sigma}}
$$

- $c^2$: nivel de la elipse en distancia de Mahalanobis al cuadrado; $\boldsymbol{\Sigma}$: matriz de covarianza 2 por 2.
:::
